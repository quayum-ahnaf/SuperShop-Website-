import { test } from "node:test";
import assert from "node:assert/strict";
process.env.DB = ":memory:";
process.env.DEMO = "true";
process.env.TEST = "1";
const { db, act, tx } = await import("./domain.ts");
const { installRecipes, library } = await import("./recipe-library.mjs");
const { searchOnline } = await import("./recipe-search.mjs");
test("library adds complete recipes without modifying existing recipes", () => {
  const original = db.prepare("select * from ingredients where recipe=1").all();
  const r = installRecipes(db);
  assert.equal(r.added, 42);
  assert.equal(r.skipped.length, 0);
  assert.equal(installRecipes(db).added, 0);
  assert.deepEqual(
    db.prepare("select * from ingredients where recipe=1").all(),
    original,
  );
  assert.equal(db.prepare("select count(*) n from recipes").get().n, 50);
  assert.equal(
    library.find((r) => r.name === "Chicken Curry").bn,
    "মুরগির ঝোল",
  );
});
test("online review requires admin, complete mapping and current units; saves scalable recipe atomically", () => {
  const admin = db.prepare("select * from users where role='admin'").get();
  const customer = db
    .prepare("select * from users where role='customer'")
    .get();
  const p = db
    .prepare("select * from products where active=1 and unit='g' limit 1")
    .get();
  const source = {
    id: "99001",
    name: "Review test recipe",
    ingredients: [
      { name: "Tomato", measure: "1 cup" },
      { name: "More tomato", measure: "2 tbsp" },
    ],
  };
  db.prepare("insert into online_recipes(id,data) values(?,?)").run(
    source.id,
    JSON.stringify(source),
  );
  const call = (u, a, b) => tx(() => act(u, a, b));
  call(customer, "requestRecipe", { id: source.id });
  assert.equal(
    db.prepare("select requested from online_recipes where id=?").get(source.id)
      .requested,
    1,
  );
  const b = {
    id: source.id,
    name: source.name,
    serves: 4,
    mapping: [
      { pid: p.id, amount: 200, unit: "g" },
      { pid: p.id, amount: 50, unit: "g" },
    ],
  };
  assert.throws(() => call(customer, "approveRecipe", b), /Access denied/);
  assert.throws(
    () =>
      call(admin, "approveRecipe", { ...b, mapping: b.mapping.slice(0, 1) }),
    /Map every/,
  );
  assert.throws(
    () =>
      call(admin, "approveRecipe", {
        ...b,
        mapping: b.mapping.map((r) => ({ ...r, unit: "ml" })),
      }),
    /unit changed/,
  );
  assert.throws(() => call(admin, "approveRecipe", { ...b, serves: 0 }));
  assert.equal(
    db.prepare("select count(*) n from recipes where name=?").get(source.name)
      .n,
    0,
  );
  const rid = call(admin, "approveRecipe", b);
  assert.equal(
    db.prepare("select amount from ingredients where recipe=?").get(rid).amount,
    250,
  );
  assert.equal(
    db.prepare("select serves from recipes where id=?").get(rid).serves,
    4,
  );
  const saved = db
    .prepare("select * from online_recipes where id=?")
    .get(source.id);
  assert.equal(saved.recipe, rid);
  assert.equal(saved.reviewed_by, admin.id);
  assert.deepEqual(JSON.parse(saved.mapping), b.mapping);
  assert.throws(() => call(admin, "approveRecipe", b), /already approved/);
});
test("external discovery returns raw measurements and handles misses", async () => {
  const fetcher = async () => ({
    ok: true,
    json: async () => ({
      meals: [
        {
          idMeal: "123",
          strMeal: "Test",
          strIngredient1: "Rice",
          strMeasure1: "1 cup",
        },
      ],
    }),
  });
  const [meal] = await searchOnline("Rice", { key: "test", fetcher });
  assert.equal(meal.ingredients[0].measure, "1 cup");
  assert.equal(meal.qty, undefined);
  assert.deepEqual(
    await searchOnline("missing", {
      key: "test",
      fetcher: async () => ({ ok: true, json: async () => ({ meals: null }) }),
    }),
    [],
  );
  await assert.rejects(searchOnline("x", { key: "test", fetcher }));
  await assert.rejects(searchOnline("rice", { key: "", fetcher }));
});
