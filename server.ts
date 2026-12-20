import { round } from "./public/math.js";
import { library } from "./recipe-library.mjs";
import { searchOnline } from "./recipe-search.mjs";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { scryptSync, timingSafeEqual, createHash } from "node:crypto";
import {
  demo,
  act,
  one,
  all,
  run,
  tx,
  user,
  token,
  Invalid,
  check,
  expected,
} from "./domain.ts";
const files = {
  "/": "public/index.html",
  "/htm.js": "node_modules/htm/dist/htm.mjs",
  "/bangla.woff2":
    "node_modules/@fontsource-variable/noto-sans-bengali/files/noto-sans-bengali-bengali-wght-normal.woff2",
  "/bn.js": "public/bn.js",
  "/i18n.js": "public/i18n.js",
  "/ui.js": "node_modules/htm/preact/standalone.mjs",
  "/icons.js": "node_modules/lucide/dist/umd/lucide.min.js",
  "/qr.js": "node_modules/qrcode-generator/dist/qrcode.mjs",
  "/font.woff2":
    "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
};
for (let path of [
  "app.js",
  "math.js",
  "planner.js",
  "recipes.js",
  "admin.js",
  "style.css",
  "shop.png",
  "0.png",
  "1.png",
  "2.png",
  "3.png",
  "ops.js",
])
  files["/" + path] = "public/" + path;
function state(me) {
  const admin = me?.role === "admin",
    cashier = me?.role === "cashier",
    picker = me?.role === "picker";
  let result: any = {
    me,
    demo,
    onlineRecipes: !!process.env.MEALDB_API_KEY,
    recipeReviews: admin
      ? all(
          "select * from online_recipes where requested=1 and recipe is null",
        ).map((r) => ({ ...JSON.parse(r.data), requested: true }))
      : [],
    currency: process.env.CURRENCY || "BDT",
    products: all(
      admin
        ? "select *,(select available from usable where pid=products.id) available from products"
        : "select id,name,brand,category,unit,size,price,discount,tax,max(0,(select available from usable where pid=products.id)) available,image,description" +
            (picker ? ",barcode,aisle,shelf" : "") +
            " from products where active=1" +
            (picker ? " or reserved>0" : ""),
    ),
    recipes: all("select * from recipes").map((x) => ({
      ...x,
      sourceId: one("select id from online_recipes where recipe=?", x.id)?.id,
      ...(() => {
        const r = library.find((r) => r.name === x.name);
        return r ? { bn: r.bn, aliases: r.search, category: r.category } : {};
      })(),
      items: all("select pid,amount from ingredients where recipe=?", x.id),
    })),
    offers: all(
      "select * from campaigns" +
        (admin
          ? ""
          : " where active=1 and date('now','+6 hours') between start and end and cap>(select count(*) from orders where campaign=campaigns.id and status!='Cancelled')"),
    ),
    orders: [],
    lists: {},
  };
  const extra = new Map(
    all(
      `select c.pid, sub.name subcategory, round(avg(r.stars),1) rating, count(r.stars) votes,
max(case when v.uid=? then r.stars end) mine, max(case when v.uid=? then 1 else 0 end) purchased
from catalog c left join categories sub on c.subcategory=sub.id left join verified v on c.pid=v.pid left join ratings r on v.uid=r.uid and r.pid=v.pid group by c.pid`,
      me?.id ?? 0,
      me?.id ?? 0,
    ).map(({ pid, ...row }) => [pid, row]),
  );
  for (const p of result.products) {
    Object.assign(p, extra.get(p.id));
    if (!demo) p.custom = true;
  }
  if (!me) return result;
  if (admin)
    for (let t of [
      "ledger",
      "brands",
      "categories",
      "quotes",
      "lots",
      "purchases",
      "deliveries",
      "suppliers",
      "shifts",
      "audit",
    ])
      result[t] = all("select * from " + t + " order by id desc");
  if (admin) result.users = all("select id,name,role,active,email from users");
  if (cashier) {
    result.expected = expected(me.id);
    result.shifts = all("select * from shifts where cashier=?", me.id);
  }
  if (me.role === "customer")
    result.lists = Object.fromEntries(
      all("select * from lists where uid=?", me.id).map((l) => [
        l.name,
        JSON.parse(l.data),
      ]),
    );
  const scope = admin
    ? "1"
    : cashier
      ? "o.status in ('Ready','Completed','Refunded')"
      : picker
        ? "(o.status='Confirmed' or o.picker=?)"
        : "o.uid=?";
  const args = admin || cashier ? [] : [me.id];
  const byOrder = new Map();
  result.orders = all(
    "select o.* from orders o where " + scope + " order by o.id desc",
    ...args,
  );
  for (const o of result.orders) {
    o.lines = [];
    o.history = [];
    if (picker) delete o.qr;
    else o.returns = [];
    byOrder.set(o.id, o);
  }
  const scoped = (q, suffix = "") =>
    all(q + " where " + scope + suffix, ...args);
  for (const l of scoped(
    "select l.*,p.brand,p.unit,p.size,coalesce(r.qty,0) returned from lines l join orders o on l.oid=o.id left join packages p on p.line=l.id left join returned_qty r on r.line=l.id",
    " order by l.id",
  )) {
    if (!admin) delete l.cost;
    byOrder.get(l.oid).lines.push(l);
  }
  const reads =
    me.role === "customer"
      ? new Map(
          all(
            "select oid,history from notification_reads where uid=?",
            me.id,
          ).map((x) => [x.oid, x.history]),
        )
      : null;
  for (const h of scoped(
    "select h.* from history h join orders o on h.oid=o.id",
    " order by h.id",
  )) {
    const o = byOrder.get(h.oid);
    o.history.push({ status: h.status, at: h.at });
    if (reads)
      o.unread =
        !!o.unread || (h.actor !== me.id && h.id > (reads.get(o.id) || 0));
  }
  if (!picker) {
    for (const payment of scoped(
      "select p.*,t.received,t.changeDue from payments p join orders o on p.oid=o.id left join tender t on t.oid=p.oid",
    )) {
      if (!admin) delete payment.cogs;
      byOrder.get(payment.oid).payment = payment;
    }
    const refunds = new Map();
    for (const r of scoped(
      "select r.* from returns r join orders o on r.oid=o.id",
      " order by r.id desc",
    )) {
      r.items = [];
      refunds.set(r.id, r);
      byOrder.get(r.oid).returns.push(r);
    }
    for (const l of scoped(
      "select rl.* from return_lines rl join returns r on r.id=rl.request join orders o on o.id=r.oid",
    ))
      refunds.get(l.request).items.push(l);
  }
  return result;
}
const digest = (x) => createHash("sha256").update(x).digest("hex"),
  attempts = new Map();
export const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  );
  const path = req.url.split("?")[0];
  if (Object.hasOwn(files, path)) {
    res.setHeader(
      "Content-Type",
      path.endsWith(".js")
        ? "text/javascript"
        : path.endsWith(".css")
          ? "text/css"
          : path.endsWith(".png")
            ? "image/png"
            : path.endsWith(".woff2")
              ? "font/woff2"
              : "text/html; charset=utf-8",
    );
    return res.end(readFileSync(files[path]));
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  try {
    const a = path.split("/")[2];
    check(
      path.startsWith("/api/") &&
        req.method === "POST" &&
        req.headers["content-type"] === "application/json" &&
        req.headers["x-smart"] === "1" &&
        (!req.headers.origin ||
          req.headers.origin ===
            (process.env.ORIGIN || "http://" + req.headers.host)),
      "Access denied",
    );
    let chunks = [],
      len = 0;
    for await (const chunk of req) {
      len += chunk.length;
      check(len < 1500000, "Image too large");
      chunks.push(chunk);
    }
    let b = JSON.parse(Buffer.concat(chunks).toString()),
      key = digest(
        req.headers.cookie?.match(/(?:^|; )sid=([a-f0-9]+)/)?.[1] || "",
      ),
      now = Date.now();
    const me = one(
      "select id,name,role,points from users join sessions on users.id=sessions.uid where active=1 and token=? and expires>?",
      key,
      now,
    );
    let data;
    if (a === "state") data = state(me);
    else if (a === "recipeSearch") {
      check(me, "Sign in first");
      const rate = "recipe-" + me.id,
        recent = (attempts.get(rate) || []).filter((t) => now - t < 60000);
      check(recent.length < 12, "Try again in one minute");
      attempts.set(rate, [...recent, now]);
      try {
        const found = await searchOnline(b.query);
        data = tx(() =>
          found.map((r) => {
            run(
              "insert into online_recipes(id,data) values(?,?) on conflict(id) do nothing",
              r.id,
              JSON.stringify(r),
            );
            const stored = one("select * from online_recipes where id=?", r.id);
            return {
              ...JSON.parse(stored.data),
              recipe: stored.recipe,
              requested: !!stored.requested,
            };
          }),
        );
      } catch (e) {
        throw new Invalid(
          e.name === "TimeoutError" ? "Recipe provider unavailable" : e.message,
        );
      }
    } else if (a === "login" || a === "register") {
      const ip = req.socket.remoteAddress;
      let recent = (attempts.get(ip) || []).filter((t) => now - t < 60000);
      check(recent.length < 20, "Try again in one minute");
      attempts.set(ip, [...recent, now]);
      let uid;
      if (a === "register") uid = user(b.email, b.name, b.password);
      else {
        let row = one(
          "select * from users where email=? and active=1",
          String(b.email).trim().toLowerCase(),
        );
        check(
          row &&
            row.role === b.role &&
            typeof b.password === "string" &&
            b.password.length <= 128 &&
            timingSafeEqual(
              scryptSync(b.password, row.hash.split(":")[0], 32),
              Buffer.from(row.hash.split(":")[1], "hex"),
            ),
          "Invalid credentials or role",
        );
        uid = row.id;
      }
      const sid = token();
      run("delete from sessions where expires<? or token=?", now, key);
      run(
        "insert into sessions values(?,?,?)",
        digest(sid),
        uid,
        now + 43200000,
      );
      res.setHeader(
        "Set-Cookie",
        "sid=" +
          sid +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200" +
          (process.env.NODE_ENV === "production" ? "; Secure" : ""),
      );
    } else if (a === "logout") {
      run("delete from sessions where token=?", key);
      res.setHeader("Set-Cookie", "sid=; Max-Age=0; Path=/");
    } else {
      check(me, "Sign in first");
      data = tx(() => {
        const r = act(me, a, b);
        if (a !== "quote")
          run(
            "insert into audit(uid,action,ref,at) values(?,?,?,?)",
            me.id,
            a,
            String(b.oid || b.id || r?.lastInsertRowid || r || ""),
            now,
          );
        if (a === "toggle") run("delete from sessions where uid=?", b.id);
        return r;
      });
    }
    res.end(JSON.stringify({ data }));
  } catch (e) {
    res.statusCode = 400;
    res.end(
      JSON.stringify({
        error:
          e instanceof Invalid
            ? e.message
            : "Check fields, duplicate records or stock constraints",
      }),
    );
  }
});
if (process.argv[2] !== "seed" && process.env.TEST !== "1")
  server.listen(
    +(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () => console.log("SmartBazar listening on " + server.address().port),
  );
