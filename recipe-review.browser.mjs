import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
const dir = mkdtempSync(join(tmpdir(), "smartbazar-review-"));
Object.assign(process.env, {
  DB: join(dir, "test.db"),
  TEST: "1",
  DEMO: "true",
  NODE_ENV: "test",
  MEALDB_API_KEY: "test",
});
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) =>
  String(url).startsWith("https://www.themealdb.com/")
    ? {
        ok: true,
        json: async () => ({
          meals: [
            {
              idMeal: "99998",
              strMeal: "Review Rice",
              strArea: "Bangladeshi",
              strIngredient1: "Rice",
              strMeasure1: "2 cups",
              strIngredient2: "Oil",
              strMeasure2: "1 tablespoon",
            },
          ],
        }),
      }
    : originalFetch(url, options);
const { server } = await import("./server.ts");
const { db } = await import("./domain.ts");
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-gpu", "--single-process", "--disable-extensions"],
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  const base = "http://127.0.0.1:" + server.address().port;
  await p.goto(base);
  async function login(role) {
    await p.evaluate(async (role) => {
      const { api } = await import("/app.js");
      await api("login", {
        email: role + "@demo.local",
        password: "Smart1234!",
        role,
      });
    }, role);
    await p.reload();
  }
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await login("customer");
  await click("Meal planner");
  assert.equal(
    await p.locator(".recipe-library input[type=search]").count(),
    1,
  );
  await p.getByLabel("Search recipes").fill("Review Rice");
  await p
    .getByRole("button", { name: "Review Rice · Online recipe", exact: true })
    .click();
  await p.getByText("Rice — 2 cups", { exact: true }).waitFor();
  assert.equal(await p.locator(".recipe-preview a").count(), 0);
  assert.equal(p.url(), base + "/");
  await click("Request admin review");
  await p.getByRole("button", { name: "Awaiting admin review" }).waitFor();
  await login("admin");
  await click("Recipes");
  await p.locator(".recipe-review").waitFor();
  await p.getByLabel("Verified servings").fill("4");
  const maps = p.locator(".ingredient-map");
  await maps.nth(0).locator("select").selectOption("3");
  await maps.nth(0).locator("input").fill("400");
  await maps.nth(1).locator("select").selectOption("8");
  await maps.nth(1).locator("input").fill("20");
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("Approve and save recipe");
  await p.getByText("No recipes awaiting review", { exact: true }).waitFor();
  await login("customer");
  await click("Meal planner");
  await p.getByLabel("Search recipes").fill("Review Rice");
  await p
    .getByRole("button", { name: "Review Rice · Ready to plan", exact: true })
    .click();
  await p.getByText("Need 800 g", { exact: false }).waitFor();
  await p.getByText("Need 40 ml", { exact: false }).waitFor();
  const savedCart = p.waitForResponse((res) => res.url().endsWith("/api/save"));
  await click("Add all to cart");
  await savedCart;
  const cart = await p.evaluate(async () => {
    const { api } = await import("/app.js");
    return (await api("state")).lists.Cart;
  });
  assert.equal(cart["3"], 1);
  assert.equal(cart["8"], 1);
  assert.deepEqual(errors, []);
  console.log(
    "Unified search → internal ingredients → admin mapping → planner → cart passed, desktop and mobile.",
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  db.close();
  globalThis.fetch = originalFetch;
}
try {
  const reopened = new DatabaseSync(process.env.DB);
  try {
    const saved = reopened
      .prepare("select recipe, mapping from online_recipes where id='99998'")
      .get();
    assert(saved.recipe);
    assert.equal(
      reopened
        .prepare("select count(*) n from ingredients where recipe=?")
        .get(saved.recipe).n,
      2,
    );
    assert.equal(JSON.parse(saved.mapping)[1].unit, "ml");
    console.log(
      "Approved recipe, source and quantities survive database reopen.",
    );
  } finally {
    reopened.close();
  }
} finally {
  rmSync(dir, { recursive: true });
}
