export const OZ = 28.349523125;
const unit: [RegExp, number][] = [[/^(kg|kgs|kilos?|kilograms?)$/, 1000], [/^(g|gr|grams?|gramos?)$/, 1], [/^(lbs?|pounds?|libras?|#)$/, OZ * 16], [/^(oz|ounces?|onzas?)$/, OZ]];

/** Grams from "1 lb 4 oz", "20 oz", "500 g" or "0.5 kg". A bare number is ounces. Null when it can't be read. */
export function parseWeight(s: string): number | null {
  const t = s.trim().toLowerCase().replace(/(\d),(\d)/g, "$1.$2");
  if (/^\d{1,6}(\.\d{1,3})?$/.test(t)) return Math.round(Number(t) * OZ) || null;
  const parts = [...t.matchAll(/(\d{1,6}(?:\.\d{1,3})?)\s*([a-z#]+)/g)];
  if (!parts.length || t.replace(/(\d{1,6}(?:\.\d{1,3})?)\s*([a-z#]+)/g, "").replace(/[\s,]/g, "")) return null;
  let g = 0;
  for (const [, n, u] of parts) {
    const found = unit.find(([re]) => re.test(u));
    if (!found) return null;
    g += Number(n) * found[1];
  }
  return Math.round(g) || null;
}
/** Pounds and ounces, the way the postal worksheet asks for them. Ounces to one decimal place, never 16. */
export function lbOz(grams: number): { lb: number; oz: number } {
  const tenths = Math.max(1, Math.round((grams / OZ) * 10));
  return { lb: Math.floor(tenths / 160), oz: (tenths % 160) / 10 };
}
export function showWeight(grams: number) {
  const { lb, oz } = lbOz(grams);
  return [lb ? `${lb} lb` : "", oz || !lb ? `${oz} oz` : ""].filter(Boolean).join(" ");
}
/** Cents from "12", "12.50" or "$1,200". Null when it can't be read. */
export function parseMoney(s: string): number | null {
  const t = s.replace(/[$\s]/g, "").replace(/,(?=\d{3}(\D|$))/g, "").replace(",", ".");
  return /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
}
export const showMoney = (cents: number) => `$${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
