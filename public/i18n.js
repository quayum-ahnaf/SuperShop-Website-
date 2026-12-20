import htm from "./htm.js";
import { h, html } from "./ui.js";
import catalog from "./bn.js";
export let bangla = localStorage.language === "bn";
const labels = new Map(
  Object.entries(catalog).map(([k, v]) => [k.toLowerCase(), v]),
);
export const digits = (v) =>
  String(v).replace(/[0-9]/g, (n) => "০১২৩৪৫৬৭৮৯"[n]);
export const latin = (v) =>
  String(v).replace(/[০-৯]/g, (n) => "০১২৩৪৫৬৭৮৯".indexOf(n));
export const normalize = (v) => latin(v).normalize("NFC").toLowerCase().trim();
export function translate(value) {
  if (typeof value === "number") return digits(value);
  if (typeof value !== "string" || !value.trim()) return value;
  const key = value.trim(),
    exact = Object.hasOwn(catalog, key)
      ? catalog[key]
      : labels.get(key.toLowerCase());
  if (exact) return value.replace(key, exact);
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(key)) return digits(value);
  if (/^[\d.,]+$/.test(key) && key.length < 10) return digits(value);
  if (/^[\d.]+ (kg|ml|g|L|pcs|pack)$/.test(key))
    return digits(value).replace(/[A-Za-z]+$/, (unit) => translate(unit));
  if (/^[\d.]+ left$/.test(key)) return digits(value).replace("left", "বাকি");
  if (key.startsWith("Insufficient stock for "))
    return "মজুত যথেষ্ট নয় — " + translate(key.slice(23));
  if (key.startsWith("Replaced "))
    return "বদলানো হয়েছে " + translate(key.slice(9));
  if (key.includes(" recorded · Change "))
    return value.replace(" recorded · Change ", " নথিভুক্ত হয়েছে · ফেরত ");
  if (key.startsWith("Change ") || key.startsWith("Card balance "))
    return value
      .replace(/^Change /, "ফেরত ")
      .replace(/^Card balance /, "কার্ডে পরিশোধযোগ্য ");
  if (/^[\d.]+% OFF$/.test(key)) return digits(value).replace("OFF", "ছাড়");
  const pieces = value.split(/(\s*[·→,:#+()%×]\s*|\s+↕|\s+–\s+)/);
  if (pieces.length > 1)
    return pieces.map((p, i) => (i % 2 ? p : translate(p))).join("");
  return value;
}
export const t = (v) => (bangla ? translate(v) : v);
export function setLanguage(bn) {
  bangla = bn;
  document.documentElement.lang = bn ? "bn" : "en";
  document.title = bn
    ? "স্মার্টবাজার · তাজা বাজার"
    : "SmartBazar · Fresh groceries";
  localStorage.language = bn ? "bn" : "en";
}
setLanguage(bangla);
// Translate rendered text only. Option values, form names and component props remain stable.
const localized = htm.bind((type, props, ...children) => {
  if (typeof type !== "string") return h(type, props, ...children);
  const attrs = { ...props };
  for (let k of ["placeholder", "alt", "title", "aria-label"])
    if (attrs[k]) attrs[k] = translate(attrs[k]);
  if (type === "input" && attrs.type === "number") {
    attrs.type = "text";
    attrs.inputMode = attrs.step ? "decimal" : "numeric";
    attrs["data-quantity"] = "1";
    if (attrs.defaultValue != null)
      attrs.defaultValue = digits(attrs.defaultValue);
    if (attrs.value != null) attrs.value = digits(attrs.value);
    const input = attrs.onInput;
    attrs.onInput = (e) => {
      const el = e.currentTarget;
      const field = document.createElement("input");
      field.type = "number";
      for (const k of ["min", "max", "step"])
        if (attrs[k] != null) field[k] = attrs[k];
      const n = latin(el.value.trim());
      field.value = n;
      el.setCustomValidity(
        n && (!field.value || !field.validity.valid)
          ? "সঠিক পরিমাণ লিখুন।"
          : "",
      );
      input?.(e);
    };
  }
  if (type === "option" && attrs.value == null) attrs.value = children.join("");
  return h(type, attrs, ...children.map(translate));
});
export function x(strings, ...values) {
  return (bangla ? localized : html)(strings, ...values);
}
