export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const sum = (a, f) => round(a.reduce((s, x) => s + f(x), 0));
export const scale = (amount, people, base) => round((amount * people) / base);
export const packs = (amount, size) => Math.ceil(amount / size);
export function totals(lines) {
  const gross = sum(lines, (l) => round(l.qty * l.price)),
    revenue = sum(lines, (l) => round(l.qty * (l.price - l.discount))),
    tax = sum(lines, (l) =>
      round((l.qty * (l.price - l.discount) * l.tax) / 100),
    ),
    cogs = sum(lines, (l) => round(l.qty * l.cost));
  return {
    gross,
    revenue,
    tax,
    cogs,
    total: round(revenue + tax),
    saving: round(gross - revenue),
  };
}
export function finance(rows) {
  const revenue = sum(rows, (r) => r.revenue),
    profit = round(revenue - sum(rows, (r) => r.cogs));
  return {
    revenue,
    profit,
    margin: revenue ? round((profit * 100) / revenue) : 0,
  };
}
export const categories = [
  "Fruit & vegetables",
  "Rice & grains",
  "Meat & fish",
  "Dairy & eggs",
  "Cooking essentials",
  "Spices",
  "Snacks & drinks",
  "Frozen foods",
  "Personal care",
  "Household",
  "Baby care",
  "Cleaning",
];
export const icons = [
  "apple",
  "wheat",
  "fish",
  "milk",
  "cooking-pot",
  "flame",
  "cup-soda",
  "snowflake",
  "bath",
  "house",
  "baby",
  "spray-can",
];
