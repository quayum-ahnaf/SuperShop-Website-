import { chromium } from "playwright-core";
import assert from "node:assert/strict";
Object.assign(process.env, {
  DB: ":memory:",
  TEST: "1",
  DEMO: "true",
  NODE_ENV: "test",
});
const { server } = await import("./server.ts");
server.listen(0, "127.0.0.1");
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-gpu", "--single-process", "--disable-extensions"],
  timeout: 15000,
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.stack);
  });
  p.on("dialog", (d) => d.accept());
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
  await p.goto("http://127.0.0.1:" + server.address().port);
  await see("Featured products");
  for (let width of [1280, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.CAPTURE)
      await p.screenshot({
        path: width === 390 ? "mobile.png" : "desktop.png",
      });
  }
  await click("Bazar planner");
  for (const mode of ["Weekly", "Monthly", "Guest", "Ramadan"]) {
    await click(mode);
    await click("Generate list");
    await p.locator("[aria-label=Alternative]").first().waitFor();
  }
  await click("Custom");
  await p.locator('[aria-label="Add ingredient"]').selectOption("1");
  await see("Need 1000 g");
  await click("Meal planner");
  await click("Generate list");
  await see("Need 1200 g");
  async function login(role) {
    await click("Sign in");
    await p.locator("[aria-label=Role]").selectOption({ label: role });
    await click("Continue");
    await see("Sign out");
    console.log(role, "signed in");
  }
  async function logout() {
    await p.getByText("Sign out", { exact: false }).first().click();
    await see("Sign in");
  }
  await login("customer");
  await click("Add");
  await click("Cart 1");
  await click("Confirm order");
  await see("Order SB-27");
  const code = await p.evaluate(async () => {
    let { api } = await import("/app.js");
    return (await api("state")).orders[0].qr;
  });
  await logout();
  await login("picker");
  await click("Accept order");
  await click("Start picking");
  await p.locator("[name=barcode]").first().fill("894100000000");
  await click("Collect");
  await see("1 of 1 collected");
  await click("Ready for checkout");
  await see("Ready for checkout");
  await logout();
  await login("cashier");
  await p.locator("[type=search]").fill(code);
  await p.locator("[name=cash],input[type=number]").first().fill("100");
  await click("Record ৳80");
  await see("Checkout · 0");
  await click("Transactions");
  await see("Receipt SB-27");
  await p.evaluate(() => (window.print = () => {}));
  await click("Print / PDF");
  const pdf = await p.pdf({ format: "A4" });
  assert(pdf.toString("ascii", 0, 4) === "%PDF");
  assert.equal(
    (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length,
    1,
  );
  await click("80 mm");
  const narrow = await p.pdf({ width: "80mm", height: "280mm" });
  assert(narrow.length > 1000);
  console.log("A4 and thermal PDFs rendered");
  await p.setViewportSize({ width: 1280, height: 800 });
  await logout();
  await login("admin");
  await see("Gross profit");
  await click("Products");
  await see("Vine Tomatoes");
  await click("Reports");
  await see("Daily sales");
  await click("Quotes");
  await click("+ New");
  await p.locator("[name=cost]").fill("71");
  await click("Save");
  await click("Issue PO");
  await click("Save");
  await click("Purchases");
  await click("Receive");
  await p.locator("[name=batch]").fill("D1");
  await p.locator("[name=invoice]").fill("342");
  await click("Save");
  await see("Goods receipt #1");
  assert.equal(errors.length, 0);
  console.log("Browser workflow passed");
} finally {
  await browser.close();
  server.close();
}
