import { x, t, bangla, normalize, translate } from "./i18n.js";
import { useState as S, useEffect, useRef } from "./ui.js";
import { api, form } from "./app.js";
const label = (r) => (bangla ? r.bn || t(r.name) : r.name);

export function RecipeSearch({
  d,
  choose = () => {},
  name,
  requested = () => {},
}) {
  const [query, Q] = S(name ? t("Chicken Biryani") : ""),
    [online, O] = S([]),
    [selected, V] = S(null),
    [busy, B] = S(false),
    [error, E] = S("");
  const revision = useRef(0);
  useEffect(() => {
    const version = ++revision.current;
    O([]);
    E("");
    B(false);
    if (!d.onlineRecipes || !d.me || query.trim().length < 2) return;
    const timer = setTimeout(async () => {
      B(true);
      try {
        const found = await api("recipeSearch", { query });
        if (revision.current === version) O(found);
      } catch (e) {
        if (revision.current === version) E(e.message);
      } finally {
        if (revision.current === version) B(false);
      }
    }, 800);
    return () => {
      clearTimeout(timer);
      revision.current++;
    };
  }, [query, d.onlineRecipes, d.me?.id]);
  const local = d.recipes.filter((r) =>
    normalize([r.name, r.bn, r.aliases, translate(r.name)].join(" ")).includes(
      normalize(query),
    ),
  );
  function pick(r, external) {
    const saved =
      external &&
      d.recipes.find((v) => v.sourceId === r.id || v.id === r.recipe);
    if (saved) r = saved;
    Q(label(r));
    V(external && !saved ? r : null);
    choose(external && !saved ? null : r);
  }
  return x`<section class="recipe-library">
    <label>Search recipes<input type="search" name=${name} value=${query} maxLength="80" autocomplete="off" onInput=${(
      e,
    ) => {
      Q(e.target.value);
      V(null);
      choose(null);
    }}/></label>
    <small>Local and online recipes in one search</small>
    <div class="recipe-list">${local.map((r) => x`<button type="button" onClick=${() => pick(r, false)}>${label(r)} · ${t("Ready to plan")}</button>`)}
    ${online.filter((r) => !d.recipes.some((v) => v.sourceId === r.id)).map((r) => x`<button type="button" onClick=${() => pick(r, true)}>${r.name} · ${t("Online recipe")}</button>`)}</div>
    ${busy && x`<p role="status">Searching online…</p>`}
    ${error && x`<p role="status">${error}</p>`}
    ${!d.me && d.onlineRecipes && x`<p>Sign in to search online recipes</p>`}
    ${!busy && !error && query.length >= 2 && !local.length && !online.length && x`<p>No matching recipes</p>`}
    ${
      selected &&
      x`<article class="recipe-preview"><h3>${selected.name}</h3><small>TheMealDB · ${selected.area}</small>
    <p>Admin must verify servings, products and quantities before planning.</p>
    <ul>${selected.ingredients.map((i) => x`<li>${i.name} — ${i.measure || t("Quantity not provided")}</li>`)}</ul>
    <button type="button" disabled=${selected.requested || busy} onClick=${async () => {
      B(true);
      E("");
      try {
        await api("requestRecipe", { id: selected.id });
        V({ ...selected, requested: true });
        await requested();
      } catch (e) {
        E(e.message);
      } finally {
        B(false);
      }
    }}>${selected.requested ? "Awaiting admin review" : "Request admin review"}</button></article>`
    }
  </section>`;
}

export function RecipeReviews({ d, send }) {
  return x`<section><h2>Online recipe reviews</h2><p>Verify quantities for the total servings. Use each product's displayed unit.</p>
  <${RecipeSearch} d=${d} requested=${() => send("state", {})}/>
  <button type="button" onClick=${() => send("state", {})}>Refresh reviews</button>
  ${!(d.recipeReviews || []).length && x`<p>No recipes awaiting review</p>`}
  ${(d.recipeReviews || []).map((r) => x`<${Review} key=${r.id} r=${r} d=${d} send=${send}/>`)}
  </section>`;
}
function Review({ r, d, send }) {
  const [mapping, M] = S(
      r.ingredients.map(() => ({ pid: "", amount: "", unit: "" })),
    ),
    [busy, B] = S(false);
  return x`<form class="recipe-review" onSubmit=${async (e) => {
    const b = form(e);
    B(true);
    try {
      await send("approveRecipe", {
        id: r.id,
        name: b.name,
        serves: b.serves,
        mapping: mapping.map((row, i) => ({ ...row, amount: b["amount" + i] })),
      });
    } finally {
      B(false);
    }
  }}><h3>${r.name}</h3><small>TheMealDB · ${r.area}</small>
  <label>Recipe name<input name="name" required maxLength="120" defaultValue=${r.name}/></label>
  <label>Verified servings<input name="serves" type="number" min="1" max="10000" required/></label>
  ${r.ingredients.map(
    (
      ingredient,
      i,
    ) => x`<div class="ingredient-map"><b>${ingredient.name} · ${ingredient.measure || t("Quantity not provided")}</b>
    <label>Store product<select required value=${mapping[i].pid} onChange=${(
      e,
    ) => {
      const p = d.products.find((p) => p.id === +e.target.value);
      M(
        mapping.map((row, j) =>
          j === i ? { pid: p?.id || "", amount: "", unit: p?.unit || "" } : row,
        ),
      );
    }}><option value="">Choose product</option>${d.products.filter((p) => p.active !== 0).map((p) => x`<option value=${p.id}>${p.name} · ${p.brand} · ${p.size} ${p.unit}</option>`)}</select></label>
    <label>${t("Total quantity")} (${mapping[i].unit || "—"})<input key=${mapping[i].pid} name=${"amount" + i} type="number" min="0.01" max="10000000" step="any" required disabled=${!mapping[i].pid}/></label>
  </div>`,
  )}
  <button class="primary" disabled=${busy || mapping.some((v) => !v.pid)}>Approve and save recipe</button></form>`;
}
