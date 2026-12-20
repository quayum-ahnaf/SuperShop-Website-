import { RecipeSearch } from "./recipes.js";
import { x, t, bangla, normalize, translate, latin } from "./i18n.js";
import { useState as S } from "./ui.js";
import { form, pack, Qty, Photo, api } from "./app.js";
import { packs, scale, sum, round } from "./math.js";
export function Planner({ d, get, add, tab, money, savePlan }) {
  const [mode, M] = S(tab === "Meal planner" ? "Meal" : "Weekly"),
    [rows, R] = S([]),
    [budget, B] = S(0),
    [notice, N] = S("");
  const recipes = d.recipes,
    products = d.products;
  const defaults = {
    1: "Vine Tomatoes",
    2: "Sagor Bananas",
    3: "Basmati Rice",
    4: "Whole Chicken",
    5: "Whole Milk",
    6: "Red Onions",
    8: "Soybean Oil",
    11: "Biryani Masala",
    12: "Red Lentils",
    13: "Atta Flour",
    14: "Dates",
    15: "Chickpeas",
    16: "Orange Juice",
    20: "Potatoes",
    21: "Bath Soap",
    22: "Detergent",
    23: "Tissues",
    24: "Biscuits",
  };
  function build(e) {
    let b = form(e),
      needs = {},
      people = +b.people + (+b.children || 0) * 0.6,
      days = +b.days || 1,
      n = people * days;
    function staple(k, v) {
      let p = products.find((p) => p.name === defaults[k]);
      if (p) need(p.id, v);
      else N("Some staples are unavailable. Add replacements below.");
    }
    function need(id, v) {
      needs[id] = round((needs[id] || 0) + v);
    }
    function dish(name, count) {
      let r = recipes.find((r) =>
        [r.name, r.bn || "", translate(r.name), r.aliases || ""].some(
          (v) => normalize(v) === normalize(name),
        ),
      );
      if (!r) {
        N("Unsupported dish. Add ingredients manually below.");
        return;
      }
      for (let l of r.items) need(l.pid, scale(l.amount, count, r.serves));
    }
    N("");
    B(+b.budget * (mode === "Guest" ? people : 1));
    if (mode === "Meal") dish(b.dish, people * b.portion);
    if (mode === "Guest") {
      let names = b.dishes.split(",").map((s) => s.trim());
      names.forEach((v) => dish(v, (people * b.meals) / names.length));
    }
    if (mode === "Ramadan") {
      for (let k of ["Sehri", "Iftar", "Dinner"]) dish(b[k], n);
      for (let [id, q] of Object.entries({
        14: 30,
        15: 40,
        16: 150,
        2: 0.5,
        12: 25,
      }))
        staple(id, q * n);
    }
    if (["Weekly", "Monthly"].includes(mode)) {
      for (let [id, q] of Object.entries({
        3: 180,
        8: 30,
        12: 50,
        13: 60,
        11: 2,
        24: 20,
        20: 80,
        6: 40,
        1: 50,
        5: 120,
        4: 80,
        21: 0.02,
        22: 8,
        23: 0.02,
      })) {
        if (b.food === "Vegetarian" && id === "4") continue;
        staple(id, q * (b["weekly" + id] ? people * 7 : n));
      }
    }
    R(
      Object.entries(needs)
        .filter(
          ([id]) =>
            get(id) &&
            !b.home
              .toLowerCase()
              .split(",")
              .map(normalize)
              .some((s) =>
                [get(id).name, translate(get(id).name)]
                  .map(normalize)
                  .includes(s),
              ),
        )
        .map(([id, v]) => ({
          pid: +id,
          amount: v,
          qty: packs(v, get(id).size),
        }))
        .sort((a, b) => get(a.pid).category.localeCompare(get(b.pid).category)),
    );
    if (Object.keys(needs).some((id) => !get(id)))
      N("Some products are archived. Add replacements manually.");
  }
  const total = sum(rows, (l) => {
    let p = get(l.pid);
    if (!p) return 0;
    return (
      round((p.price - p.discount) * l.qty) +
      round(((p.price - p.discount) * l.qty * p.tax) / 100)
    );
  });
  const field = (label, name, value, type = "number", min = 1) =>
    x`<label>${label}<input type=${type} required name=${name} min=${min} defaultValue=${type === "text" ? t(value) : value}/></label>`;
  return x`<h1>${"Smart " + tab}</h1>${
    mode !== "Meal" &&
    x`<div class="tools">${[
      "Weekly",
      "Monthly",
      "Guest",
      "Ramadan",
      "Custom",
    ].map(
      (k) =>
        x`<button class=${mode === k ? "primary" : ""} onClick=${() => {
          M(k);
          R([]);
          N("");
          B(0);
        }}>${k}</button>`,
    )}</div>`
  }

<p>Adjustable estimates. Set your preferences, then review the packs before adding them.</p>
<div class="split"><form key=${mode + bangla} onSubmit=${build}>
<datalist id="dishes">${recipes.map((r) => x`<option value=${bangla ? r.bn || t(r.name) : r.name}/>`)}</datalist>
${
  mode === "Meal" &&
  x`<${RecipeSearch} d=${d} name="dish" choose=${(r) => {
    if (!r) {
      R([]);
      return;
    }
    const f = document.querySelector("[name=people]")?.form;
    const count =
      +latin(String(f?.elements.people?.value || 8)) *
      +latin(String(f?.elements.portion?.value || 1));
    R(
      r.items
        .filter((l) => get(l.pid))
        .map((l) => ({
          pid: l.pid,
          amount: scale(l.amount, count, r.serves),
          qty: packs(scale(l.amount, count, r.serves), get(l.pid).size),
        })),
    );
    N(
      r.items.some((l) => !get(l.pid))
        ? "Some products are archived. Add replacements manually."
        : "",
    );
  }}/><label>Portion<select name="portion"><option value="1">Regular</option><option value=".75">Small</option><option value="1.5">Large</option></select></label>`
}
${mode !== "Custom" && field(mode === "Guest" ? "Guests" : ["Weekly", "Monthly"].includes(mode) ? "Adults" : "People", "people", mode === "Meal" ? 8 : 4)}
${["Weekly", "Monthly"].includes(mode) && x`${field("Children", "children", 0, "number", 0)}<label>Preference<select name="food"><option value="Mixed">Mixed</option><option value="Vegetarian">Vegetarian</option></select></label>`}
${mode === "Monthly" && x`<b>Buy one week at a time</b>${[1, 4, 5, 6, 20].map((id) => x`<label><input type="checkbox" name=${"weekly" + id}/>${defaults[id]}</label>`)}`}
${["Weekly", "Monthly", "Ramadan"].includes(mode) && field("Days", "days", mode === "Weekly" ? 7 : 30)}
${mode === "Guest" && x`${field("Event", "event", "Family dinner", "text")}${field("Meals", "meals", 1)}${field("Dishes, separated by commas", "dishes", "Chicken Biryani, Beef Tehari", "text")}`}
${mode === "Ramadan" && ["Sehri", "Iftar", "Dinner"].map((k, i) => x`<label>${k}<input name=${k} list="dishes" defaultValue=${t(["Khichuri", "Chola", "Chicken Biryani"][i])}/></label>`)}
${field(mode === "Guest" ? "Budget per guest" : "Budget (0 for none)", "budget", 0, "number", 0)}
<label>Already at home<input name="home" placeholder="Red Onions, Sugar"/></label>
<button class="primary">${mode === "Custom" ? "Start blank list" : "Generate list"}</button></form>
<section><h2>Estimate · ${money(total)}</h2>${budget > 0 && x`<p>${bangla ? money(budget) + " বাজেটের " + ((100 * total) / budget).toLocaleString("bn-BD", { maximumFractionDigits: 2 }) + "%" : round((100 * total) / budget) + "% of " + money(budget)}</p><progress class=${total > budget ? "over" : ""} max=${budget} value=${total}/>`}${notice}
${rows.map((l, i) => {
  let p = get(l.pid),
    edit = (o) =>
      R(
        rows
          .map((r, j) => (j === i ? { ...r, ...o } : r))
          .filter((r) => r.qty > 0),
      );
  if (!p)
    return x`<div class="row">No longer available<button onClick=${() => edit({ qty: 0 })}>Remove</button></div>`;
  return x`<div class="row"><${Photo} p=${p}/><div class="grow"><small>${p.category} · Need ${l.amount} ${p.unit}</small><br/><select aria-label="Alternative" onChange=${(
    e,
  ) => {
    let v = get(e.target.value);
    edit({ pid: v.id, qty: packs(l.amount, v.size) });
  }}>${products.filter((z) => z.category === p.category && p.unit === z.unit).map((z) => x`<option selected=${z.id === p.id} value=${z.id}>${z.name} · ${z.brand} · ${pack(z)}</option>`)}</select><p>${money(p.price - p.discount)} per pack ${p.discount ? " · " + t("Savings") + " " + money(p.discount) : ""} ${p.available < l.qty ? " · Insufficient stock" : ""}</p></div><${Qty} n=${l.qty} change=${(qty) => edit({ qty })}/><button onClick=${() => edit({ qty: 0 })}>Remove</button></div>`;
})}
<select aria-label="Add ingredient" value="" onChange=${(e) => {
    let p = get(e.target.value);
    if (p) {
      const found = rows.find((r) => r.pid === p.id);
      R(
        found
          ? rows.map((l) =>
              l === found
                ? { ...l, qty: l.qty + 1, amount: l.amount + p.size }
                : l,
            )
          : [...rows, { pid: p.id, qty: 1, amount: p.size }],
      );
      e.target.value = "";
    }
  }}><option value="">+ Add ingredient</option>${products.map((p) => x`<option value=${p.id}>${p.name} · ${p.brand}</option>`)}</select>
<div class="tools">${rows.length > 0 && x`<button onClick=${() => savePlan(rows)}>Save plan</button>`}<button class="primary" disabled=${!rows.length || rows.some((l) => !get(l.pid))} onClick=${() => add(rows)}>Add all to cart</button></div></section></div>`;
}
