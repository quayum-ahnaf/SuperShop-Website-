import { test, after } from "node:test";
import assert from "node:assert/strict";
import { packs, finance, scale, totals } from "./public/math.js";
Object.assign(process.env, {
  DB: ":memory:",
  TEST: "1",
  DEMO: "true",
  NODE_ENV: "test",
});
const { server } = await import("./server.ts");
await new Promise((r) => server.listen(0, "127.0.0.1", r));
after(() => server.close());
function client() {
  let cookie = "";
  return async (action, b = {}) => {
    let r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + action,
      {
        method: "POST",
        headers: { cookie, "x-smart": "1", "content-type": "application/json" },
        body: JSON.stringify(b),
      },
    );
    cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    let v = await r.json();
    if (v.error) throw Error(v.error);
    return v.data;
  };
}
const [c, p, k, a] = await Promise.all(
  ["customer", "picker", "cashier", "admin"].map(async (role) => {
    let call = client();
    await call("login", {
      email: role + "@demo.local",
      password: "Smart1234!",
      role,
    });
    return call;
  }),
);
const order = (pid, qty) =>
  c("order", { items: [{ pid, qty }], preference: "Ask" });
const stock = async (pid) =>
  (await a("state")).products.find((p) => p.id === pid);
test("permissions and customer registration", async () => {
  const guest = client();
  await assert.rejects(guest("claim", { oid: 26 }));
  await guest("register", {
    email: "guest@test.local",
    password: "example123",
    name: "guest",
    role: "admin",
  });
  assert.equal((await guest("state")).me.role, "customer");
  await assert.rejects(guest("cancel", { oid: 26 }));
  await assert.rejects(c("product", {}), /denied/);
  assert.equal((await c("state")).products[0].cost, undefined);
  assert.ok((await c("state")).products.length >= 100);
});
test("meal scaling, pack rounding, discount, tax, profit", async () => {
  assert.equal(scale(600, 8, 4), 1200);
  assert.equal(packs(1200, 1000), 2);
  assert.deepEqual(
    totals([{ qty: 2, price: 100, discount: 10, tax: 5, cost: 60 }]),
    { gross: 200, revenue: 180, tax: 9, cogs: 120, total: 189, saving: 20 },
  );
  assert.deepEqual(finance([{ revenue: 180, cogs: 120 }]), {
    profit: 60,
    margin: 33.33,
    revenue: 180,
  });
  await assert.rejects(
    c("quote", { items: [{ pid: 1, qty: 1 }], code: "BAZAR10" }),
  );
  assert.equal(
    (await c("quote", { items: [{ pid: 19, qty: 1 }], code: "BAZAR10" })).total,
    720,
  );
});
test("product create, edit, last unit contention and cancellation", async () => {
  let sample = {
    ...(await stock(1)),
    id: undefined,
    sku: "sample",
    barcode: "sample",
    stock: 1,
  };
  let pid = await a("product", sample);
  await a("product", { ...sample, id: pid, price: 123 });
  assert.equal((await stock(pid)).price, 123);
  const attempts = await Promise.allSettled([order(pid, 1), order(pid, 1)]);
  assert.equal(attempts.filter((v) => v.status === "fulfilled").length, 1);
  assert.equal((await stock(pid)).reserved, 1);
  await c("cancel", {
    oid: attempts.find((v) => v.status === "fulfilled").value,
  });
  assert.equal((await stock(pid)).reserved, 0);
});
test("claim once, missing, approval, barcode, QR retrieval, payment and return", async () => {
  const before = await stock(20);
  let oid = await c("order", {
    items: [
      { pid: 1, qty: 1 },
      { pid: 2, qty: 1 },
    ],
    preference: "Ask",
  });
  let { qr, lines } = (await c("state")).orders.find((o) => o.id === oid);
  await p("claim", { oid });
  await assert.rejects(p("claim", { oid }));
  await p("start", { oid });
  await assert.rejects(p("ready", { oid }));
  await p("missing", { oid, line: lines[1].id });
  let line = lines[0].id;
  await p("missing", { oid, line, alt: 20 });
  await assert.rejects(p("ready", { oid }));
  await c("approve", { oid, line });
  await assert.rejects(p("collect", { oid, line, barcode: "wrong" }));
  await p("collect", { oid, line, barcode: before.barcode });
  await p("ready", { oid });
  assert.equal((await k("state")).orders.find((o) => o.qr === qr).id, oid);
  await assert.rejects(k("pay", { oid, method: "Cash", cash: 0 }));
  assert.equal(await k("pay", { oid, method: "Cash", cash: 100 }), 45);
  await assert.rejects(k("pay", { oid, method: "Card" }));
  assert.equal((await stock(20)).stock, before.stock - 1);
  assert.equal((await stock(20)).reserved, before.reserved);
  let sold = (await a("state")).orders.find((o) => o.id === oid);
  assert.equal(sold.payment.cogs, before.cost);
  await k("refund", { oid, reason: "Return" });
  await a("return", { oid });
  assert.equal((await stock(20)).stock, before.stock);
});
test("purchase partial delivery and excess rejection", async () => {
  let id = await a("purchase", { pid: 3, supplier: 2, qty: 6, cost: 50 });
  const before = await stock(3);
  const b = { id, qty: 4, batch: "A", invoice: "123" };
  await a("receive", b);
  await assert.rejects(a("receive", b));
  assert.equal((await stock(3)).stock, before.stock + 4);
  await a("receive", { ...b, qty: 2 });
  await a("settle", { id });
  assert.equal((await a("state")).purchases[0].paid, 300);
});
test("confirmation retry, stale quote and cashier coupons", async () => {
  const request = "test-retry",
    items = [{ pid: 19, qty: 1 }],
    b = { items, preference: "Never", request };
  await assert.rejects(c("order", { ...b, expected: 790 }));
  const oid = await c("order", { ...b, expected: 800 });
  assert.equal(await c("order", b), oid);
  const l = (await c("state")).orders.find((o) => o.id === oid).lines[0];
  await p("claim", { oid });
  await a("release", { oid });
  await assert.rejects(p("start", { oid }));
  await p("claim", { oid });
  await p("start", { oid });
  await p("collect", { oid, line: l.id, barcode: (await stock(19)).barcode });
  await p("ready", { oid });
  await k("coupon", { oid, code: "BAZAR10" });
  await assert.rejects(k("coupon", { oid, code: "BAZAR10" }));
  await assert.rejects(
    k("pay", { oid, method: "Cash", cash: 800, expected: 800 }),
  );
  assert.equal(
    await k("pay", { oid, method: "Cash", cash: 800, expected: 720 }),
    80,
  );
  const old = await stock(19);
  await a("product", {
    ...old,
    brand: "new",
    size: 1100,
    price: 910,
    cost: 630,
  });
  const sale = (await a("state")).orders.find((o) => o.id === oid);
  assert.equal(sale.lines[0].brand, old.brand);
  assert.equal(sale.lines[0].size, old.size);
  assert.equal(sale.payment.changeDue, 80);
  assert.equal(sale.payment.cogs, old.cost);
  const expected = (await k("state")).expected;
  await k("refund", { oid, reason: "Full return" });
  await a("return", { oid });
  assert.equal((await k("state")).expected, expected - 720);
});
test("suspended employee loses access and cannot log back in", async () => {
  const employee = client(),
    b = {
      email: "test@demo.local",
      role: "cashier",
      password: "sample123",
      name: "Counter",
    };
  const id = await a("staff", b);
  await employee("login", b);
  await a("toggle", { id });
  assert.equal((await employee("state")).me, undefined);
  await assert.rejects(employee("login", b));
  await a("toggle", { id });
  await employee("login", b);
});
test("expired delivery excluded from checkout and physical stock reconciles", async () => {
  const before = await stock(6),
    id = await a("purchase", { pid: 6, supplier: 1, qty: 4, cost: 25 });
  await a("receive", {
    id,
    qty: 4,
    batch: "expired",
    invoice: "42",
    expiry: "2020-01-01",
  });
  assert.equal((await stock(6)).available, before.available);
  await assert.rejects(order(6, before.available + 1));
  await a("stock", { kind: "Expired", pid: 6, qty: 4 });
  const { products, lots } = await a("state");
  for (let p of products)
    assert.equal(
      p.stock,
      lots.filter((l) => l.pid === p.id).reduce((s, l) => s + l.remaining, 0),
    );
});
test("partial returns reconcile actual cash, original batches and order quantities", async () => {
  const pid = 7,
    old = await stock(pid);
  const po = await a("purchase", { pid, qty: 3, cost: 60, supplier: 2 });
  await a("receive", {
    id: po,
    qty: 3,
    batch: "short",
    expiry: "2035-01-01",
    invoice: "batch123",
  });
  const oid = await order(pid, 3);
  await p("claim", { oid });
  await p("start", { oid });
  const pending = (await c("state")).orders.find((o) => o.id === oid);
  assert.equal(pending.unread, true);
  await c("read", { oid });
  assert.equal(
    (await c("state")).orders.find((o) => o.id === oid).unread,
    false,
  );
  const line = pending.lines[0].id;
  await p("collect", { oid, line, barcode: old.barcode });
  await p("ready", { oid });
  await k("pay", { oid, method: "Mixed", cash: 100 });
  const cash = (await k("state")).expected;
  const refund = (qty) =>
    k("refund", { oid, reason: "Pack returned", items: [{ line, qty }] });
  const first = await refund(1);
  await assert.rejects(refund(1));
  await a("declineReturn", { oid, request: first });
  const request = await refund(1);
  await assert.rejects(a("return", { oid, request: first }));
  await a("return", { oid, request });
  await assert.rejects(a("return", { oid, request }));
  await assert.rejects(refund(3));
  assert.equal((await k("state")).expected, cash - 100);
  const state = await a("state"),
    sale = state.orders.find((o) => o.id === oid);
  assert.equal(sale.status, "Completed");
  assert.equal(sale.lines[0].returned, 1);
  assert.equal(sale.returns[0].amount, 125);
  assert.equal(state.lots.find((l) => l.batch === "short").remaining, 1);
  await a("return", { oid, request: await refund(2) });
  assert.equal(
    (await a("state")).orders.find((o) => o.id === oid).status,
    "Refunded",
  );
  assert.equal((await stock(pid)).stock, old.stock + 3);
  assert.equal((await k("state")).expected, cash - 100);
});
test("managed categories and brands preserve history and enforce hierarchy", async () => {
  await assert.rejects(c("category", { name: "invalid" }));
  const category = await a("category", { name: "Organic" });
  const sub = await a("category", { name: "Fresh produce", parent: category });
  await assert.rejects(a("category", { name: "Third", parent: sub }));
  const brand = await a("brand", { name: "New supplier" });
  const row = {
    ...(await stock(1)),
    sku: "organic",
    barcode: "organic-1",
    brand: "New supplier",
    category: "Organic",
    subcategory: "Fresh produce",
    id: undefined,
  };
  const pid = await a("product", row);
  assert.equal((await stock(pid)).subcategory, "Fresh produce");
  await a("brand", { id: brand, name: "Bakery" });
  await a("category", { id: category, name: "Organics" });
  assert.equal((await stock(pid)).brand, "Bakery");
  assert.equal((await stock(pid)).category, "Organics");
  assert.equal((await stock(pid)).subcategory, "Fresh produce");
  await assert.rejects(
    a("product", { ...row, id: pid, category: "Dairy & eggs" }),
  );
});
test("ratings require a retained purchase and customers own their lists", async () => {
  const bought = (await c("state")).orders.find((o) => o.status === "Completed")
    .lines[0].pid;
  await c("rate", { pid: bought, stars: 4 });
  await c("rate", { pid: bought, stars: 5 });
  const prod = (await client()("state")).products.find((z) => z.id === bought);
  assert.equal(prod.rating, 5);
  assert.equal(prod.votes, 1);
  assert.equal(prod.mine, null);
  await assert.rejects(c("rate", { pid: 98, stars: 4 }));
  await assert.rejects(c("rate", { pid: bought, stars: 6 }));
  await c("save", { name: "Family", data: [{ pid: bought, qty: 2 }] });
  await c("deleteList", { name: "Family" });
  assert.equal((await c("state")).lists.Family, undefined);
});
test("admin dispatch, employee changes and session revocation", async () => {
  const oid = await order(1, 1);
  await assert.rejects(c("assign", { oid, picker: 2 }));
  await assert.rejects(a("assign", { oid, picker: 3 }));
  await a("assign", { oid, picker: 2 });
  await assert.rejects(a("toggle", { id: 2 }));
  await p("start", { oid });
  await c("cancel", { oid });
  const staff = {
    name: "Floater",
    role: "picker",
    email: "floater@demo.local",
    password: "not-a-secret",
  };
  const id = await a("staff", staff),
    employee = client();
  await employee("login", staff);
  await a("staff", {
    ...staff,
    id,
    name: "Day crew",
    password: "new-floater-password",
  });
  assert.equal((await employee("state")).me, undefined);
  await assert.rejects(employee("login", staff));
  await employee("login", { ...staff, password: "new-floater-password" });
  assert.equal((await employee("state")).me.name, "Day crew");
});
