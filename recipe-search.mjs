// Discovery results are never converted into quantities or cart items automatically.
const cache = new Map();
export async function searchOnline(
  query,
  { key = process.env.MEALDB_API_KEY, fetcher = fetch } = {},
) {
  if (!key) throw Error("Online recipe search is not configured");
  if (typeof query !== "string" || query.trim().length < 2 || query.length > 80)
    throw Error("Enter at least two characters");
  const q = query.trim().toLowerCase(),
    cached = cache.get(q);
  if (fetcher === fetch && cached && cached.expires > Date.now())
    return cached.data;
  const url =
    "https://www.themealdb.com/api/json/v1/" +
    encodeURIComponent(key) +
    "/search.php?s=" +
    encodeURIComponent(q);
  const res = await fetcher(url, {
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (!res.ok) throw Error("Recipe provider unavailable");
  const { meals } = await res.json();
  if (meals !== null && !Array.isArray(meals))
    throw Error("Recipe provider unavailable");
  const data = (meals || [])
    .slice(0, 12)
    .map((m) => ({
      id: String(m.idMeal || ""),
      name: String(m.strMeal || "").slice(0, 120),
      area: String(m.strArea || "").slice(0, 80),
      url: /^\d+$/.test(m.idMeal)
        ? "https://www.themealdb.com/meal/" + m.idMeal
        : "",
      ingredients: Array.from({ length: 20 }, (_, i) => ({
        name: String(m["strIngredient" + (i + 1)] || "").slice(0, 120),
        measure: String(m["strMeasure" + (i + 1)] || "").slice(0, 120),
      })).filter((i) => i.name.trim()),
    }))
    .filter((m) => m.name && /^\d{1,12}$/.test(m.id) && m.ingredients.length);
  if (fetcher === fetch) {
    if (cache.size >= 100) cache.delete(cache.keys().next().value);
    cache.set(q, { data, expires: Date.now() + 600000 });
  }
  return data;
}
