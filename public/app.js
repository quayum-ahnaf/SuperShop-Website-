import { h, useEffect as effect, useRef, useState as S, render } from "./ui.js";
import { categories, icons, totals, round, sum } from "./math.js";
import {
  x,
  bangla,
  setLanguage,
  t,
  translate,
  normalize,
  latin,
} from "./i18n.js";
import { Planner } from "./planner.js";
import { Operations } from "./ops.js";
import { Admin } from "./admin.js";
export function I({ n, size = 19 }) {
  let icon =
    lucide.icons[
      n
        .split("-")
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join("")
    ];
  return h(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1.9,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": true,
    },
    ...(icon || []).map(([tag, p]) => h(tag, p)),
  );
}
export const date = (t) =>
  new Date(t).toLocaleString(bangla ? "bn-BD" : "en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
    hour12: !bangla,
  });
export const pack = (p) =>
  p.size >= 1000 && ["ml", "g"].includes(p.unit)
    ? p.size / 1000 + " " + (p.unit === "ml" ? "L" : "kg")
    : p.size + " " + p.unit;
export function Photo({ p }) {
  return !p
    ? null
    : p.image
      ? x`<img class="photo" src=${p.image} alt=${p.name}/>`
      : !p.custom && p.id >= 7 && p.id <= 102
        ? x`<div role="img" aria-label=${p.name} class="photo fruit" style=${{ backgroundImage: "url(/" + Math.floor((p.id - 7) / 24) + ".png)", backgroundSize: "600% 400%", backgroundPosition: ((p.id - 7) % 6) * 20 + "% " + (Math.floor(((p.id - 7) % 24) / 6) * 100) / 3 + "%" }}/>`
        : !p.custom && p.id <= 6
          ? x`<div role="img" aria-label=${p.name} class="photo fruit" style=${{ backgroundPosition: ((p.id - 1) % 3) * 50 + "% " + (p.id <= 3 ? 50 : 100) + "%" }}/>`
          : x`<div class="photo placeholder"><${I} n=${icons[categories.indexOf(p.category)] || "package"} size=${55}/></div>`;
}
export function Qty({ n, change }) {
  return x`<div class="qty"><button aria-label="Decrease" onClick=${() => change(n - 1)}>−</button>${n}<button aria-label="Increase" onClick=${() => change(n + 1)}>+</button></div>`;
}
export const form = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget));
  for (const field of e.currentTarget.querySelectorAll(
    "[data-quantity],[name=items],[name=products]",
  ))
    if (field.name) data[field.name] = latin(field.value);
  return data;
};
export async function api(a, b = {}) {
  const r = await fetch("/api/" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Smart": "1" },
    body: JSON.stringify(b),
  });
  const { data, error } = await r.json();
  if (error) throw Error(error);
  return data;
}
const nav = {
  customer: [
    "Shop",
    "Meal planner",
    "Bazar planner",
    "Deals",
    "My orders",
    "Saved",
  ],
  picker: ["Picking"],
  cashier: ["Checkout", "Transactions", "Shift"],
  admin: [
    "Overview",
    "Products",
    "Categories",
    "Brands",
    "Inventory",
    "Suppliers",
    "Quotes",
    "Purchases",
    "Recipes",
    "Offers",
    "Team",
    "Orders",
    "Reports",
  ],
};
const staffSymbols = {
  admin: [
    "layout-dashboard",
    "package",
    "layers",
    "tags",
    "warehouse",
    "truck",
    "file-text",
    "shopping-cart",
    "chef-hat",
    "badge-percent",
    "users",
    "clipboard-list",
    "chart-column",
  ],
  cashier: ["scan-line", "receipt", "clock"],
  picker: ["clipboard-list"],
};
const symbols = [
  "store",
  "chef-hat",
  "calendar-days",
  "badge-percent",
  "package",
  "heart",
];
function App() {
  const saves = useRef(Promise.resolve()),
    snapshot = useRef(0);
  const [notice, Notify] = S("");
  effect(() => {
    if (notice) {
      const timer = setTimeout(() => Notify(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [notice]);

  const [request, renew] = S(() =>
      crypto.getRandomValues(new Uint32Array(4)).join("-"),
    ),
    [d, set] = S(),
    [page, P] = S(""),
    [q, Q] = S(""),
    [cat, C] = S(""),
    [login, L] = S(false),
    [role, R] = S("customer"),
    [reg, G] = S(false),
    [err, E] = S(""),
    [cart, K] = S({}),
    [fav, F] = S([]),
    [code, B] = S(""),
    [quote, T] = S(),
    [sort, Y] = S("Featured"),
    [compare, H] = S([]),
    [bn, N] = S(bangla),
    [stock, U] = S(false),
    [brand, setBrand] = S(""),
    [sub, setSub] = S("");
  const refresh = async (init = false) => {
    const version = ++snapshot.current;
    const data = await api("state");
    if (version !== snapshot.current) return;
    if (d?.me?.id !== data.me?.id) {
      init = true;
      go("");
      H([]);
      B("");
      Y("Featured");
      U(false);
      G(false);
      L(false);
      R("customer");
    }
    set(data);
    if (init) {
      K(data.lists.Cart || JSON.parse(localStorage.guest || "{}"));
      F(data.lists.Favorites || []);
    }
  };
  effect(() => {
    refresh(true).catch((e) => E(e.message));
  }, []);
  effect(() => {
    if (d?.me) {
      let timer = setInterval(() => refresh().catch(() => {}), 10000);
      return () => clearInterval(timer);
    }
  }, [d?.me?.id]);
  const items = Object.entries(cart).map(([pid, qty]) => ({ pid: +pid, qty }));
  effect(() => {
    T(null);
    if (d?.me?.role === "customer" && items.length && page === "Cart") {
      let live = true;
      api("quote", { items, code })
        .then((r) => live && T(r))
        .catch((e) => live && T({ error: e.message }));
      return () => (live = false);
    }
  }, [cart, code, page, d]);
  if (!d) return x`<main>${err || "Opening SmartBazar…"}</main>`;
  let me = d.me,
    r = me?.role || "customer",
    customer = r === "customer",
    pages = nav[r],
    tab = page || pages[0],
    products = d.products,
    get = (id) => products.find((p) => p.id == id),
    money = (n) =>
      (d.currency === "BDT" ? "৳" : d.currency + " ") +
      Number(n).toLocaleString(bn ? "bn-BD" : "en-BD", {
        maximumFractionDigits: 2,
      });
  function go(p) {
    P(p);
    setBrand("");
    setSub("");
    Q("");
    C("");
    E("");
    window.scrollTo(0, 0);
  }
  async function send(a, b, done) {
    try {
      E("");
      if (["order", "logout", "deleteList"].includes(a)) await saves.current;
      let value = await api(a, b);
      if (!["login", "register"].includes(a)) await refresh();
      await done?.(value);
      return true;
    } catch (e) {
      E(e.message);
      return false;
    }
  }
  function save(name, data) {
    if (!me) {
      L(true);
      return;
    }
    saves.current = saves.current.then(async () => {
      try {
        await api("save", { name, data });
        if (!["Cart", "Favorites"].includes(name)) {
          Notify("List saved");
          await refresh();
        }
      } catch (e) {
        E(e.message);
      }
    });
  }
  function savePlan(rows) {
    if (!me) return L(true);
    const name = prompt(t("List name"))?.trim();
    if (!name) return;
    if (["Cart", "Favorites"].includes(name))
      return E("Use a different list name");
    save(
      name,
      rows.map(({ pid, qty }) => ({ pid, qty })),
    );
  }
  function update(o) {
    let next = Object.fromEntries(Object.entries(o).filter(([k, v]) => v > 0));
    for (const [pid, qty] of Object.entries(next)) {
      if (qty > (get(pid)?.available ?? 0) && qty > (cart[pid] || 0)) {
        E("Insufficient stock for " + (get(pid)?.name || "archived item"));
        return false;
      }
    }
    K(next);
    if (me) save("Cart", next);
    else localStorage.guest = JSON.stringify(next);
  }
  function add(rows) {
    let next = { ...cart };
    for (let l of rows) next[l.pid] = (next[l.pid] || 0) + l.qty;
    if (update(next) !== false) go("Cart");
  }
  function auth(e) {
    let b = form(e);
    send(reg ? "register" : "login", { ...b, role }, async () => {
      if (role === "customer" && localStorage.guest) {
        let s = await api("state"),
          next = { ...s.lists.Cart };
        for (let [k, n] of Object.entries(JSON.parse(localStorage.guest)))
          next[k] = (next[k] || 0) + n;
        await api("save", { name: "Cart", data: next });
        delete localStorage.guest;
      }
      await refresh(true);
      if (role === "customer" && page === "Cart") go("Cart");
    });
  }
  const count = sum(items, (l) => l.qty),
    rows = items.map((l) => ({ ...get(l.pid), ...l })),
    info = quote && !quote.error ? quote : totals(rows),
    props = { d, get, money, send, add, go, tab, savePlan };
  const words = [
    "বাজার",
    "খাবার পরিকল্পনা",
    "বাজার পরিকল্পনা",
    "অফার",
    "আমার অর্ডার",
    "সংরক্ষিত",
  ];
  let history = d.orders
      .filter((o) => o.status === "Completed")
      .flatMap((o) => o.lines.map((l) => l.pid)),
    score = (p) =>
      history.filter((i) => i === p.id).length * 5 +
      Number(fav.includes(p.id)) * 3 +
      Number(!!p.discount);
  let list = products.filter(
    (p) =>
      (!stock || p.available > 0) &&
      (!cat || cat === p.category) &&
      (!brand || p.brand === brand) &&
      (!sub || p.subcategory === sub) &&
      (!q ||
        [p.name, p.brand, p.category, p.subcategory || ""].some((v) =>
          [v, translate(v)].some((s) => normalize(s).includes(normalize(q))),
        )) &&
      (tab !== "Deals" || p.discount) &&
      (tab !== "Saved" || fav.includes(p.id)) &&
      (tab !== "Compare" || compare.includes(p.id)),
  );
  if (sort === "Price ↑")
    list.sort((a, b) => a.price - a.discount - b.price + b.discount);
  else if (sort === "Price ↓")
    list.sort((a, b) => b.price - b.discount - a.price + a.discount);
  else if (sort === "For you") list.sort((a, b) => score(b) - score(a));
  function card(p) {
    let liked = fav.includes(p.id),
      checked = compare.includes(p.id);
    return x`<article class="product" key=${p.id}>
<div class="between top">${p.discount ? x`<mark>${Math.round((p.discount / p.price) * 100)}% OFF</mark>` : x`<span/>`}<button aria-label="Favorite" class=${liked ? "liked plain" : "plain"} onClick=${() => {
      if (!me) return L(true);
      let f = liked ? fav.filter((i) => i !== p.id) : [...fav, p.id];
      F(f);
      save("Favorites", f);
    }}><${I} n="heart"/></button></div>
<${Photo} p=${p}/><small>${p.brand} · ${pack(p)}</small><h3>${p.name}</h3>${p.rating && x`<small class="rating">★ ${p.rating} (${p.votes})</small>`}
<div class="between"><strong>${money(p.price - p.discount)} <del>${p.discount ? money(p.price) : ""}</del></strong>${cart[p.id] ? x`<${Qty} n=${cart[p.id]} change=${(n) => update({ ...cart, [p.id]: n })}/>` : x`<button class="add" disabled=${p.available <= 0} onClick=${() => update({ ...cart, [p.id]: 1 })}><${I} n="plus"/> Add</button>`}</div>
<details><summary>${p.available <= 0 ? "Sold out" : p.available < 10 ? p.available + " left" : "In stock"} · Options</summary><p>${p.description}</p>${
      p.purchased === 1 &&
      x`<label>Rate your purchase<select aria-label="Rating" onChange=${(e) => {
        if (e.target.value) send("rate", { pid: p.id, stars: e.target.value });
      }}><option value="">Choose rating</option>${[1, 2, 3, 4, 5].map((n) => x`<option value=${n} selected=${n === p.mine}>${"★".repeat(n)}</option>`)}</select></label>`
    }<button onClick=${() => H(checked ? compare.filter((i) => i !== p.id) : [...compare, p.id])}>${checked ? "Remove comparison" : "Compare"}</button><button onClick=${() => {
      go("Shop");
      C(p.category);
    }}>Similar products</button></details></article>`;
  }
  return x`<header class=${r}><div class="wrap between mast"><button class="brand plain" onClick=${() => go("")}><b><${I} n="shopping-basket" size=${26}/></b>Smart<span>Bazar</span></button>
${
  customer &&
  x`<label class="search"><${I} n="search"/><input type="search" placeholder=${bn ? "পণ্য খুঁজুন" : "Search groceries, brands and more…"} value=${q} onInput=${(
    e,
  ) => {
    Q(e.target.value);
    P("Shop");
    setBrand("");
    setSub("");
    C("");
  }}/></label>`
}
<button class="plain lang" aria-label="Change language" onClick=${() => {
    setLanguage(!bn);
    N(!bn);
  }}><${I} n="languages" size=${16}/>${bn ? "EN" : "বাংলা"}</button>
<button class="plain" onClick=${() => (me ? send("logout", {}) : L(true))}><${I} n=${me ? "log-out" : "circle-user-round"}/>${me ? me.name + " · Sign out" : "Sign in"}</button>
${customer && x`<button class="primary" onClick=${() => go("Cart")}><${I} n="shopping-cart"/>${bn ? "কার্ট" : "Cart"} <b class="count">${count}</b></button>`}</div>
<nav class="wrap">${pages.map((p, i) => x`<button class=${tab === p ? "selected" : ""} onClick=${() => go(p)}><${I} n=${customer ? symbols[i] : staffSymbols[r][i]}/>${customer && bn ? words[i] : p}${p === "My orders" && d.orders.some((o) => o.unread) && x`<b class="unread">${d.orders.filter((o) => o.unread).length}</b>`}</button>`)}${customer && compare.length > 0 && x`<button onClick=${() => go("Compare")}>Compare (${compare.length})</button>`}</nav></header>
${notice && x`<div class="toast" role="status">${notice}</div>`}
${err && x`<button class="error" role="alert" onClick=${() => E("")}>${err} ×</button>`}
${
  login &&
  x`<div class="overlay"><form key=${role + reg} onSubmit=${auth}><div class="between"><h2>${reg ? "Create account" : role + " sign in"}</h2><button type="button" onClick=${() => L(false)}>×</button></div>
<select aria-label="Role"  onChange=${(e) => {
    R(e.target.value);
    G(false);
  }}>${Object.keys(nav).map((v) => x`<option value=${v} selected=${v === role || v === sort}>${v}</option>`)}</select>
${reg && x`<label>Name<input required name="name"/></label>`}
<label>Email<input type="email" name="email" required defaultValue=${d.demo && !reg ? role + "@demo.local" : ""}/></label>
<label>Password<input name="password" type="password" required minlength="8" defaultValue=${d.demo && !reg ? "Smart1234!" : ""}/></label>
${d.demo && !reg && x`<small>Development demo · Smart1234!</small>`}<button class="primary">${reg ? "Register" : "Continue"}</button>
${role === "customer" && x`<button type="button" onClick=${() => G(!reg)}>${reg ? "Back to sign in" : "Create customer account"}</button>`}</form></div>`
}
<main class="wrap" key=${me?.id || "guest"}>${
    r === "admin"
      ? x`<${Admin} ...${props}/>`
      : !customer || tab === "My orders"
        ? me
          ? x`<${Operations} ...${props}/>`
          : x`<button onClick=${() => L(true)}>Sign in to track orders</button>`
        : tab.includes("planner")
          ? x`<${Planner} key=${tab} ...${props}/>`
          : tab === "Cart"
            ? x`<h1>Your cart</h1>${
                !count
                  ? x`<button onClick=${() => go("Shop")}>Browse products</button>`
                  : x`<div class="split"><section>${rows.map(
                      (
                        l,
                      ) => x`<div class="row"><${Photo} p=${l}/><div class="grow"><b>${l.name || "Unavailable"}</b><p>${l.name && pack(l)} · ${money(l.price - l.discount)}</p>
<select aria-label="Replace" value="" onChange=${(e) => {
                        let k = e.target.value;
                        if (k)
                          update({
                            ...cart,
                            [l.pid]: 0,
                            [k]: (cart[k] || 0) + l.qty,
                          });
                      }}><option value="">Replace product</option>${products.filter((p) => p.category === l.category && p.id !== l.pid).map((p) => x`<option value=${p.id}>${p.name} · ${p.brand} · ${pack(p)}</option>`)}</select></div><${Qty} n=${l.qty} change=${(n) => update({ ...cart, [l.pid]: n })}/><button onClick=${() => update({ ...cart, [l.pid]: 0 })}>Remove</button></div>`,
                    )}
<button onClick=${() => savePlan(items)}>Save list</button></section>
<form onSubmit=${(e) => {
                      let values = form(e);
                      if (!me) return L(true);
                      send(
                        "order",
                        {
                          items,
                          code,
                          request,
                          expected: quote.total,
                          ...values,
                        },
                        () => {
                          renew(
                            crypto
                              .getRandomValues(new Uint32Array(4))
                              .join("-"),
                          );
                          K({});
                          B("");
                          go("My orders");
                        },
                      );
                    }}>
<label>Substitutions<select name="preference"><option value="Ask">Ask me first</option><option value="Allow">Allow equivalent packs</option><option value="Never">Do not replace</option></select></label>
<label>Coupon<input value=${code} onInput=${(e) => B(e.target.value)}/></label>
${quote?.error}<p>Subtotal ${money(info.gross)} · Savings ${money(info.saving)} · Tax ${money(info.tax)}</p><h2>Total ${money(info.total)}</h2><button disabled=${me && (!quote || quote.error)} class="primary">${me ? "Confirm order" : "Sign in to confirm"}</button></form></div>`
              }`
            : x`
${tab === "Shop" && !q && !cat && x`<div class="hero"><small><${I} n="leaf" size=${16}/> FRESH FROM THE MARKET</small><h1>${bn ? "প্রতিদিনের বাজার," : "Fresh groceries,"}<br/><em>${bn ? "এখন আরও সহজ।" : "smarter shopping."}</em></h1><button onClick=${() => go("Deals")}>Shop today’s deals <${I} n="arrow-right"/></button></div>`}
${
  tab === "Shop" &&
  !q &&
  x`<div class="between"><h2>Shop by category</h2><div><button aria-label="Previous categories" onClick=${() => document.querySelector(".cats").scrollBy(-500, 0)}>‹</button> <button aria-label="Next categories" onClick=${() => document.querySelector(".cats").scrollBy(500, 0)}>›</button></div></div>
<div class="cats">${[...new Set(products.map((p) => p.category))].map(
    (c, i) =>
      x`<button class=${c === cat ? "chosen" : ""} onClick=${() => {
        setSub("");
        setBrand("");
        C(cat === c ? "" : c);
      }}><b class=${"c" + (i % 6)}><${I} n=${icons[categories.indexOf(c)] || "package"} size=${24}/></b>${c}</button>`,
  )}</div>`
}
${
  tab === "Saved" &&
  x`<p>${me?.points || 0} loyalty points · Saved lists ${Object.entries(d.lists)
    .filter(([k]) => !["Cart", "Favorites"].includes(k))
    .map(
      ([k, v]) =>
        x`<span class="listChip"><button onClick=${() => add(v)}>${k} + cart</button><button aria-label="Delete list" onClick=${() => {
          if (confirm(t("Delete list") + " — " + k + "?"))
            send("deleteList", { name: k });
        }}><${I} n="trash-2"/></button></span>`,
    )}</p>`
}
${tab === "Deals" && d.offers.map((c) => x`<section><b>${c.name} · ${c.code}</b> · ${c.kind} ${c.value} · Minimum ${money(c.minimum)} · ${c.start} to ${c.end} · Full-price items only</section>`)}
<div class="between"><h2>${q ? "Search results" : cat || (tab === "Shop" ? "Featured products" : tab)}</h2><div class="tools catalog-tools"><select aria-label="Brand" onChange=${(e) => setBrand(e.target.value)}><option value="" selected=${!brand}>All brands</option>${[...new Set(products.filter((p) => !cat || p.category === cat).map((p) => p.brand))].sort().map((v) => x`<option value=${v} selected=${v === brand}>${v}</option>`)}</select>
${products.some((p) => p.subcategory && (!cat || p.category === cat)) && x`<select aria-label="Subcategory" onChange=${(e) => setSub(e.target.value)}><option value="" selected=${!sub}>All subcategories</option>${[...new Set(products.filter((p) => p.subcategory && (!cat || p.category === cat)).map((p) => p.subcategory))].map((v) => x`<option value=${v} selected=${v === sub}>${v}</option>`)}</select>`}
<label><input type="checkbox" checked=${stock} onChange=${() => U(!stock)}/> In stock</label><select aria-label="Sort" onChange=${(e) => Y(e.target.value)} >${["Featured", "For you", "Price ↑", "Price ↓"].map((v) => x`<option value=${v} selected=${v === role || v === sort}>${v}</option>`)}</select></div></div>
${sort === "For you" && x`<p>Based on previous purchases, favorites and discounts.</p>`}
<div class="grid">${list.length ? list.map(card) : "No products here yet."}</div>`
  }${customer && count > 0 && ["Shop", "Deals", "Saved", "Compare"].includes(tab) && x`<button class="primary floating" onClick=${() => go("Cart")}><${I} n="shopping-cart"/> View cart · ${count} · ${rows.every((l) => l.name) ? money(info.total) : "Check items"}</button>`}</main>`;
}
render(x`<${App}/>`, document.getElementById("app"));
