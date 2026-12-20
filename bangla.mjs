import { chromium } from "playwright-core";
import assert from "node:assert/strict";
Object.assign(process.env, {
  DB: ":memory:",
  TEST: "1",
  DEMO: "true",
  NODE_ENV: "test",
});
const { server } = await import("./server.ts");
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-gpu", "--single-process", "--disable-extensions"],
});
try {
  const p = await browser.newPage(),
    errors = [];
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => {
    console.log(e.stack);
    errors.push(e);
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
  const check = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    if (
      process.env.CAPTURE &&
      ["bn-shop", "bn-phone", "bn-admin", "bn-money", "bn-meal"].includes(name)
    )
      await p.screenshot({ path: name + ".png" });
    const s = await p.locator("body").innerText();
    const unknown = [
      ...new Set(s.replace(/\S+@\S+/g, "").match(/[a-zA-Z]+/g)),
    ].filter(
      (v) =>
        ![
          "Smart",
          "Bazar",
          "SmartBazar",
          "EN",
          "B",
          "SB",
          "CSV",
          "BAZAR",
        ].includes(v),
    );
    assert.deepEqual(unknown, [], name + " untranslated");
    console.log(name, "passed");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " width",
    );
  };
  await p.goto("http://127.0.0.1:" + server.address().port);
  await click("Change language");
  await see("টমেটো");
  await check("bn-shop");
  await p.setViewportSize({ width: 390, height: 844 });
  await see("টমেটো");
  await check("bn-phone");
  await p.locator("[type=search]").fill("পেঁয়াজ");
  await see("লাল পেঁয়াজ");
  await click("অফার");
  await check("bn-deals");
  await click("খাবার পরিকল্পনা");
  await p.locator("[name=people]").fill("৮");
  await click("তালিকা তৈরি করুন");
  await see("১২০০ গ্রাম");
  await check("bn-meal");
  await click("বাজার পরিকল্পনা");
  for (const m of ["সাপ্তাহিক", "মাসিক", "অতিথি", "রমজান"]) {
    await click(m);
    await click("তালিকা তৈরি করুন");
    await see("প্রয়োজন");
    await check("bn-" + m);
  }
  async function login(role) {
    await click("লগইন");
    await p.locator(".overlay select").selectOption(role);
    await click("এগিয়ে যান");
    await see("লগআউট");
  }
  async function logout() {
    await p.getByText("লগআউট", { exact: false }).first().click();
    await see("লগইন");
  }
  await login("customer");
  await click("যোগ করুন");
  await click("কার্ট ১");
  await check("bn-cart");
  await click("অর্ডার নিশ্চিত করুন");
  await see("অর্ডার SB-");
  await check("bn-order");
  await logout();
  await login("picker");
  await click("অর্ডার নিন");
  await click("সংগ্রহ শুরু করুন");
  await check("bn-pick");
  await p.locator("[name=barcode]").first().fill("৮৯৪১০০০০০০০০");
  await click("সংগ্রহ করুন");
  await see("সংগৃহীত");
  await click("চেকআউটের জন্য প্রস্তুত");
  await p.locator("[name=barcode]").waitFor({ state: "hidden" });
  await logout();
  await login("cashier");
  await check("bn-money");
  await p.locator("input[data-quantity]").first().fill("১০০");
  await click("নথিভুক্ত করুন ৳৮০");
  await see("রসিদ দেখুন");
  await click("রসিদ দেখুন");
  await see("রসিদ SB-");
  await check("bn-receipt");
  await click("টাকা ফেরতের অনুরোধ");
  await p.locator("[name=reason]").fill("ক্ষতিগ্রস্ত");
  await p.locator(".ticket form input[data-quantity]").first().fill("1");
  await click("অনুরোধ পাঠান");
  await see("অনুরোধ করা হয়েছে");
  await logout();
  await login("admin");
  await see("মোট মুনাফা");
  await check("bn-overview");
  await p.setViewportSize({ width: 1280, height: 844 });
  await check("bn-admin");
  for (let name of [
    "পণ্য",
    "বিভাগ",
    "ব্র্যান্ড",
    "মজুত",
    "সরবরাহকারী",
    "দরপত্র",
    "ক্রয়",
    "রেসিপি",
    "অফার",
    "কর্মী",
    "অর্ডার",
    "প্রতিবেদন",
  ]) {
    await click(name);
    await check("bn-" + name);
  }
  await click("অর্ডার");
  await click("ফেরতের অনুরোধ");
  await click("ফেরত নিয়ে টাকা ফেরত দিন");
  await see("কোনো অর্ডার পাওয়া যায়নি");
  await click("ভাষা পরিবর্তন করুন");
  await see("Reports");
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
  server.close();
}
