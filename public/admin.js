import { RecipeReviews } from "./recipes.js";
import { x, t, bangla, normalize, translate, latin } from "./i18n.js";
import { useState as S } from "./ui.js";
import { form, date, I } from "./app.js";
import { Operations, Print } from "./ops.js";
import { round, sum, finance, totals } from "./math.js";
const day = (t) => new Date(t + 21600000).toISOString().slice(0, 10);
function csv(data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          [
            Object.keys(data[0]).map(t),
            ...data.map((r) =>
              Object.values(r).map((v) => (typeof v === "string" ? t(v) : v)),
            ),
          ]
            .map((row) =>
              row
                .map(
                  (v) =>
                    '"' +
                    String(v ?? "")
                      .replace(/^[=+@\-\t\r]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "SmartBazar.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}
function Table({ rows, tools }) {
  let [q, Q] = S(""),
    [page, P] = S(0),
    [key, K] = S(""),
    [direction, D] = S(1);
  if (!rows.length) return x`<p>No records</p>`;
  const keys = Object.keys(rows[0]),
    list = rows
      .filter((r) =>
        Object.values(r).some((v) =>
          [v, translate(v)].some((s) => normalize(s).includes(normalize(q))),
        ),
      )
      .sort((a, b) =>
        key
          ? direction *
            String(t(a[key])).localeCompare(
              String(t(b[key])),
              bangla ? "bn" : "en",
              {
                numeric: true,
              },
            )
          : 0,
      );
  return x`<div class="tools"><input type="search" placeholder="Filter records" onInput=${(
    e,
  ) => {
    Q(e.target.value);
    P(0);
  }}/><button disabled=${!list.length} onClick=${() => csv(list)}>CSV</button><button disabled=${!page} onClick=${() => P(page - 1)}>Previous</button> ${page + 1} <button disabled=${list.length <= (page + 1) * 15} onClick=${() => P(page + 1)}>Next</button></div><div class="scroll"><table><thead><tr>${tools && x`<th>Actions</th>`}${keys.map(
    (k) =>
      x`<th onClick=${() => {
        K(k);
        D(-direction);
      }}>${k} ↕</th>`,
  )}</tr></thead><tbody>${list.map((r, i) => x`<tr class=${Math.floor(i / 15) === page ? "" : "extra"}>${tools && x`<td>${tools(r)}</td>`}${keys.map((k) => x`<td>${r[k]}</td>`)}</tr>`)}</tbody></table></div>`;
}
const fields = {
  Categories: "name parent",
  Brands: "name",
  Products:
    "name brand category subcategory sku barcode unit size price cost discount tax stock minimum aisle shelf supplier expiry active description",
  Quotes: "pid supplier cost",
  Suppliers: "name contact phone email address terms",
  Recipes: "name serves items",
  Offers: "name code kind value category products minimum start end cap active",
  Team: "name email password role",
  Inventory: "pid kind qty",
  Purchases: "pid supplier qty cost",
  Receive: "qty batch expiry invoice",
};
const action = {
  Categories: "category",
  Brands: "brand",
  Products: "product",
  Quotes: "bid",
  Suppliers: "supplier",
  Recipes: "recipe",
  Offers: "campaign",
  Team: "staff",
  Inventory: "stock",
  Purchases: "purchase",
  Receive: "receive",
};
function Editor({ mode, row, d, send, close }) {
  const [category, setCategory] = S(row.category || "");
  const roots = d.categories.filter((c) => !c.parent);
  let choices = {
    parent: [
      ["", "Top level"],
      ...roots.filter((c) => c.id !== row.id).map((c) => [c.id, c.name]),
    ],
    subcategory: [
      ["", "None"],
      ...d.categories
        .filter(
          (c) =>
            c.parent && c.parent === roots.find((p) => p.name === category)?.id,
        )
        .map((c) => [c.name, c.name]),
    ],
    supplier: d.suppliers.map((s) => [s.id, s.name]),
    pid: d.products.map((p) => [p.id, p.id + " · " + p.name]),
    active: [
      [1, "Active"],
      [0, "Inactive"],
    ],
    role: ["picker", "cashier"],
    unit: ["g", "ml", "pcs", "pack"],
    kind:
      mode === "Offers"
        ? [
            "Percent",
            "Fixed",
            "BOGO",
            "Bundle",
            "Weekend",
            "Loyalty",
            "Ramadan",
          ]
        : [
            "Damaged",
            "Expired",
            "Received",
            "Transfer in",
            "Transfer out",
            "Adjustment",
          ],
  };
  async function submit(e) {
    let b = form(e);
    if (row.id) b.id = row.id;
    if (mode === "Products") {
      b.previousStock = row.stock;
      b.image = row.image || "";
      let file = e.currentTarget.querySelector("[type=file]").files[0];
      if (file)
        b.image = await new Promise((resolve) => {
          let f = new FileReader();
          f.onload = () => resolve(f.result);
          f.readAsDataURL(file);
        });
    }
    await send(action[mode], b, close);
  }
  return x`<div class="overlay"><form class=${mode === "Products" || mode === "Offers" ? "wide" : ""} onSubmit=${submit}><div class="between"><h2>${mode}</h2><button type="button" onClick=${close}>×</button></div>
${fields[mode].split(" ").map((k) => {
  let type = ["expiry", "start", "end"].includes(k)
    ? "date"
    : ["password", "email"].includes(k)
      ? k
      : [
            "size",
            "price",
            "cost",
            "tax",
            "discount",
            "stock",
            "minimum",
            "serves",
            "value",
            "qty",
            "cap",
          ].includes(k)
        ? "number"
        : "text";
  if (mode === "Team" && row.id && k === "role")
    return x`<input type="hidden" name="role" value=${row.role}/>`;
  if (mode === "Team" && row.id && k === "password")
    return x`<label>New password (optional)<input name="password" type="password" autoComplete="new-password" minlength="8"/></label>`;
  if (k === "category" || k === "brand")
    return x`<label>${k}<input list=${"choices-" + k} name=${k} defaultValue=${row[k] || ""} onInput=${(
      e,
    ) => {
      if (k === "category") setCategory(e.target.value);
    }}/><datalist id=${"choices-" + k}>${(k === "category" ? roots : d.brands).map((c) => x`<option value=${c.name}>${c.name}</option>`)}</datalist></label>`;
  return x`<label>${k === "items" ? "Ingredients (product ID:amount, e.g. 3:600,4:1000)" : k === "products" ? "Product IDs, comma separated" : k}
${choices[k] ? x`<select name=${k}>${choices[k].map((v) => (Array.isArray(v) ? x`<option value=${v[0]} selected=${row[k] == v[0]}>${v[1]}</option>` : x`<option value=${v} selected=${row[k] === v}>${v}</option>`))}</select>` : x`<input name=${k} type=${type} step=".01" defaultValue=${row[k] ?? (type === "number" ? 0 : "")}/>`}</label>`;
})}
${mode === "Products" && x`<label>Product photo<input type="file" accept="image/png,image/jpeg,image/webp"/></label>`}<button class="primary">Save</button></form></div>`;
}
export function Admin(props) {
  let { d, tab, get, send, money } = props;
  const [edit, E] = S(),
    [from, F] = S(day(Date.now() - 29 * 86400000)),
    [to, T] = S(day(Date.now())),
    [report, R] = S("Daily sales");
  if (tab === "Orders") return x`<${Operations} ...${props}/>`;
  const period = (t) => day(t) >= from && day(t) <= to,
    orders = d.orders
      .filter((o) => o.payment && o.status === "Completed")
      .map((o) => {
        const lines = o.lines
          .map((l) => ({ ...l, qty: round(l.qty - l.returned) }))
          .filter((l) => l.qty > 0);
        return { ...o, lines, payment: { ...o.payment, ...totals(lines) } };
      }),
    sales = orders.filter((o) => period(o.payment.at)),
    payments = sales.map((o) => o.payment),
    { revenue, profit, margin } = finance(payments);
  const inventory = d.products.map((p) => ({
    id: p.id,
    name: p.name,
    stock: p.stock,
    reserved: p.reserved,
    available: Math.max(0, p.available),
    reorder: Math.max(0, Math.ceil(2 * p.minimum - p.available)),
    minimum: p.minimum,
    expiry: p.expiry,
    value: round(p.stock * p.cost),
  }));
  const low = inventory.filter((p) => p.available <= p.minimum),
    po = d.purchases.map((p) => ({
      ...p,
      name: get(p.pid).name,
      balance: round(p.received * p.cost - p.paid),
      ordered: date(p.at),
    }));
  function group(key, lines = false) {
    let groups = new Map();
    for (let o of sales)
      for (let l of lines ? o.lines : [o.payment]) {
        let k = key(o, l),
          r = groups.get(k) || {
            group: k,
            volume: 0,
            revenue: 0,
            profit: 0,
            discount: 0,
          };
        let v = lines ? l.qty * (l.price - l.discount) : l.revenue;
        r.volume = round(r.volume + (lines ? l.qty : 1));
        r.revenue = round(r.revenue + v);
        r.profit = round(r.profit + v - (lines ? l.qty * l.cost : l.cogs));
        r.discount = round(
          r.discount +
            (lines
              ? l.qty * l.discount
              : sum(o.lines, (x) => x.discount * x.qty)),
        );
        r.margin = r.revenue ? round((100 * r.profit) / r.revenue) : 0;
        groups.set(k, r);
      }
    return [...groups.values()];
  }
  const batches = d.lots
    .filter((l) => l.remaining > 0)
    .map((l) => ({ ...l, name: get(l.pid).name, received: date(l.at) }));
  const productsBySales = group((o, l) => l.name, true);
  const reports = {
    "Best sellers": [...productsBySales].sort((a, b) => b.volume - a.volume),
    "Highest profit": [...productsBySales].sort((a, b) => b.profit - a.profit),
    Returns: d.orders.flatMap((o) =>
      o.returns
        .filter((r) => period(r.at))
        .map(({ items, ...r }) => ({ ...r, at: date(r.at) })),
    ),
    "Low stock": low,
    Batches: batches,
    "Slow movers": inventory.filter(
      (p) =>
        !sales.some((o) => o.lines.some((l) => l.pid === p.id && l.qty > 0)),
    ),
    "Daily sales": group((o) => day(o.payment.at)),
    "Weekly sales": group((o) =>
      day(o.payment.at - new Date(day(o.payment.at)).getUTCDay() * 86400000),
    ),
    "Monthly sales": group((o) => day(o.payment.at).slice(0, 7)),
    Categories: group((o, l) => l.category, true),
    Products: productsBySales,
    Payments: group((o) => o.payment.method),
    Hours: group((o) => (new Date(o.payment.at).getUTCHours() + 6) % 24),
    Customers: group((o) => o.uid),
    Pickers: group((o) => o.picker),
    Cashiers: group((o) => o.payment.cashier),
    Campaigns: group((o) => o.campaign || "None"),
    Shifts: d.shifts
      .filter((s) => period(s.at))
      .map((s) => ({
        ...s,
        at: date(s.at),
        variance: round(s.counted - s.expected),
      })),
    Inventory: inventory,
    Expiry: batches.filter(
      (p) => p.expiry && p.expiry <= day(Date.now() + 30 * 86400000),
    ),
    Movements: d.ledger
      .filter((l) => period(l.at))
      .map((l) => ({ ...l, time: date(l.at) })),
    Purchases: po.filter((p) => period(p.at)),
    Outstanding: po.filter((p) => p.balance > 0),
    Deliveries: d.deliveries.filter((p) => period(p.at)),
    Audit: d.audit
      .filter((p) => period(p.at))
      .map((p) => ({ ...p, at: date(p.at) })),
  };
  const metrics = {
    "Today’s sales": money(
      sum(
        orders.filter((o) => day(o.payment.at) === day(Date.now())),
        (o) => o.payment.revenue,
      ),
    ),
    "Month to date": money(
      sum(
        orders.filter(
          (o) => day(o.payment.at).slice(0, 7) === day(Date.now()).slice(0, 7),
        ),
        (o) => o.payment.revenue,
      ),
    ),
    Revenue: money(revenue),
    "Gross profit": money(profit),
    "Gross margin": margin + "%",
    Orders: d.orders.filter((o) => period(o.created)).length,
    "Average sale": money(round(revenue / (sales.length || 1))),
    Customers: reports.Customers.length,
    "Low stock": low.length,
    "Out of stock": low.filter((p) => !p.available).length,
    "Pending purchases": po.filter((p) => p.received < p.qty).length,
    "Awaiting picking": d.orders.filter((o) => o.status === "Confirmed").length,
    "Stock value": money(sum(inventory, (p) => p.value)),
    "Expiry alerts": reports.Expiry.length,
  };
  let tables = {
    Categories: d.categories,
    Brands: d.brands,
    Products: d.products.map(({ image, mine, purchased, ...p }) => p),
    Suppliers: d.suppliers.map((s) => ({
      ...s,
      balance: sum(
        po.filter((p) => p.supplier === s.id),
        (p) => p.balance,
      ),
    })),
    Quotes: d.quotes.map((q) => ({
      ...q,
      product: get(q.pid).name,
      company: d.suppliers.find((s) => s.id === q.supplier).name,
      date: date(q.at),
    })),
    Inventory: inventory,
    Team: d.users,
    Offers: d.offers,
    Recipes: d.recipes.map((r) => ({
      ...r,
      items: r.items.map((l) => l.pid + ":" + l.amount).join(","),
    })),
    Purchases: po,
  };
  function tools(r) {
    let button = (name, mode, row) =>
      x`<button onClick=${() => E({ mode, row })}>${name}</button>`;
    if (tab === "Categories" || tab === "Brands") return button("Edit", tab, r);
    if (tab === "Quotes")
      return button("Issue PO", "Purchases", {
        pid: r.pid,
        supplier: r.supplier,
        cost: r.cost,
        qty: 1,
      });
    if (tab === "Team")
      return (
        ["picker", "cashier"].includes(r.role) &&
        x`${button("Edit", "Team", r)}<button onClick=${() => send("toggle", { id: r.id })}>${r.active ? "Suspend" : "Activate"}</button>`
      );
    if (tab === "Inventory")
      return x`${button("Move", "Inventory", { pid: r.id })}${button("Reorder", "Purchases", { pid: r.id, supplier: get(r.id).supplier, cost: get(r.id).cost, qty: r.reorder })}`;
    if (tab === "Purchases")
      return x`${r.received < r.qty && button("Receive", "Receive", { id: r.id, qty: r.qty - r.received })}${r.balance > 0 && x`<button onClick=${() => send("settle", { id: r.id })}>Settle</button>`}<${Print} id=${"po" + r.id}/>`;
    return x`${button("Edit", tab, tab === "Products" ? get(r.id) : r)}${tab === "Suppliers" && r.email && x`<a href=${"mailto:" + r.email}> Email</a>`}${tab === "Recipes" && x`<button onClick=${() => send("removeRecipe", { id: r.id })}>Remove</button>`}`;
  }
  const data = reports[report];
  const history = reports["Daily sales"].sort((a, b) =>
    a.group.localeCompare(b.group),
  );
  const peak = Math.max(1, ...history.map((r) => r.revenue));
  const icons = [
    "sun",
    "calendar",
    "banknote",
    "trending-up",
    "percent",
    "shopping-bag",
    "receipt",
    "users",
    "package-minus",
    "package-x",
    "truck",
    "clock",
    "warehouse",
    "calendar-clock",
  ];
  const top = reports["Best sellers"].slice(0, 4);

  return x`<div class="between"><h1>${tab}</h1>${tables[tab] && x`<button class="primary" onClick=${() => E({ mode: tab, row: {} })}>+ ${tab === "Inventory" ? "Movement" : "New"}</button>`}</div>
${tab === "Recipes" && x`<${RecipeReviews} d=${d} send=${send}/>`}
${edit && x`<${Editor} ...${edit} d=${d} send=${send} close=${() => E(null)}/>`}
${
  tables[tab]
    ? x`<section><${Table} key=${tab} rows=${tables[tab]} tools=${tools}/></section>${tab === "Purchases" && po.map((p) => x`<section id=${"po" + p.id}><b>SmartBazar · PO #${p.id} · ${d.suppliers.find((s) => s.id === p.supplier)?.name}</b><p>${p.name} × ${p.qty} at ${money(p.cost)} · Received ${p.received} · Due ${money(p.balance)}</p>${d.deliveries.filter((v) => v.po === p.id).map((v) => x`<p>Goods receipt #${v.id} · ${date(v.at)} · ${v.qty} packs · Batch ${v.batch} · Expires ${v.expiry} · Invoice ${v.invoice}</p>`)}</section>`)}`
    : x`
<div class="tools">${["Today", "Yesterday", "7 days", "30 days"].map(
        (v, i) =>
          x`<button onClick=${() => {
            F(day(Date.now() - [0, 1, 6, 29][i] * 86400000));
            T(day(Date.now() - (i === 1 ? 86400000 : 0)));
          }}>${v}</button>`,
      )}<input aria-label="Start" type="date" value=${from} max=${to} onInput=${(e) => F(e.target.value)}/><input aria-label="End" type="date" value=${to} min=${from} onInput=${(e) => T(e.target.value)}/></div>
${
  tab === "Overview" &&
  x`<div class="metrics">${Object.entries(metrics)
    .slice(0, 5)
    .map(
      ([k, v], i) =>
        x`<article><small><${I} n=${icons[i]}/> ${k}</small><h2>${v}</h2></article>`,
    )}</div>
<div class="insights">
<section><h2>Daily sales</h2>${
    history.length
      ? x`<div class="bars">${history.map(
          (r) =>
            x`<button aria-label=${r.group + " · " + money(r.revenue)} title=${r.group + " · " + money(r.revenue)} style=${{ height: Math.max(3, (100 * r.revenue) / peak) + "%" }} onClick=${() => {
              F(r.group);
              T(r.group);
            }}/>`,
        )}</div><div class="between"><small>${history[0].group}</small><small>${money(peak)}</small><small>${history.at(-1).group}</small></div>`
      : x`<p>No records</p>`
  }</section>
<section><h2>Best sellers</h2>${top.length ? top.map((r, i) => x`<div class="ranking"><mark>${i + 1}</mark><b>${r.group}</b><span>${r.volume} packs</span></div>`) : x`<p>No records</p>`}</section>
</div><section class="kpis">${Object.entries(metrics)
    .slice(5)
    .map(
      ([k, v], i) =>
        x`<div><${I} n=${icons[i + 5]}/><small>${k}</small><b>${v}</b></div>`,
    )}</section>`
}
<section id="reports"><div class="between"><h2>${report} · ${from} – ${to}</h2><select onChange=${(e) => R(e.target.value)}>${Object.keys(reports).map((k) => x`<option value=${k} selected=${report === k}>${k}</option>`)}</select><${Print} id="reports"/></div>
${tab !== "Overview" && data[0]?.revenue != null && x`<p>Revenue by group</p><div class="chart">${data.map((r) => x`<div title=${r.group + " · " + money(r.revenue)} style=${{ height: (100 * r.revenue) / Math.max(1, ...data.map((z) => z.revenue)) + "%" }}/>`)}</div>`}
<${Table} key=${report} rows=${data}/></section>`
}`;
}
