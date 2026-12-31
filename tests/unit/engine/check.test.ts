import { expect, test } from "vitest";
import { check, type Box, toLines } from "@/engine/check";
import { hear } from "@/engine/list";
import { countries, mail } from "@/engine/rules";
import { runBoxes } from "../../../eval/boxes.run";

const box = (text: string, x: Partial<Box> = {}): Box => ({ country: "PH", service: "priority", kind: "gift", contact: "555-0100", boxGrams: null, ...x, lines: toLines(hear(text)) });
const flags = (text: string, x: Partial<Box> = {}) => check(box(text, x)).lines.map((l) => l.flags.map((f) => f.rule));
const whole = (text: string, x: Partial<Box> = {}) => check(box(text, x)).box.filter((b) => b.level !== "note").map((b) => b.id);

test("40 boxes worked by hand", () => { const r = runBoxes(); expect(r.wrong).toEqual([]); expect([r.whole, r.lines]).toEqual([40, 118]); });

test("a line needs a real description, a code, how many, weight, value and origin", () => {
  const b = box("2 cotton bath towel $6"), at = (x: object) => check({ ...b, lines: [{ ...b.lines[0], ...x }] }).lines[0].gaps;
  expect(at({ origin: "India" })).toEqual([]);
  expect(at({})).toEqual(["origin"]);
  expect(at({ origin: "India", cents: null })).toEqual(["value"]);
  expect(at({ origin: "India", cents: 0 })).toEqual(["value"]);
  expect(at({ origin: "India", grams: null })).toEqual(["weight"]);
  expect(at({ origin: "India", quantity: 0 })).toEqual(["quantity"]);
  expect(at({ origin: "India", text: "gifts", code: "630260" })).toEqual(["vague"]);
});
test("words that say nothing are never enough", () => {
  for (const w of ["clothes", "ropa", "damit", "gifts", "regalos", "food", "comida", "stuff and gifts"]) expect([w, check(box(w)).lines.every((l) => l.gaps.includes("vague"))]).toEqual([w, true]);
});
test("limits for the box", () => {
  expect(whole("1 cotton bath towel $6", { boxGrams: 21_000 })).toEqual(["weight"]);
  expect(whole("1 cotton bath towel $6", { service: "packet", boxGrams: 1_900 })).toEqual(["weight"]);
  expect(whole("1 cotton bath towel $401", { service: "packet" })).toEqual(["packet-value"]);
  expect(whole("1 cotton bath towel $6", { boxGrams: 10 })).toEqual(["scale"]);
  expect(whole("3 cotton bath towel $900")).toEqual(["filing"]);
  expect(whole("2 cotton bath towel $1200")).toEqual([]);
  expect(whole("3 new iphone $90")).toEqual(["lithium-count"]);
});
test("coffee limits count every line together", () => {
  expect(flags("2 instant coffee in plastic 200 g")).toEqual([[]]);
  expect(flags("2 instant coffee in plastic 200 g; 1 instant coffee in plastic 100 g").every((f) => f.includes("ph-instant-coffee"))).toBe(true);
});
test("the same box gets another answer in another country", () => {
  const answers = Object.keys(countries).map((c) => check(box("1 ground coffee in plastic 300 g; 1 shampoo; 1 ibuprofen", { country: c as Box["country"] })).lines.map((l) => l.answer[0]).join(""));
  expect(Object.fromEntries(Object.keys(countries).map((c, i) => [c, answers[i]]))).toEqual({ PH: "gsg", MX: "nns", GT: "ngg", DO: "ggg", JM: "sgn", GH: "gng" });
});
test("a settled stop lets the line through, with the name kept", () => {
  const b = box("1 shampoo $4"), settled = { "ph-liquids": { how: "not-this" as const, why: "Solid bar", by: "Ana", at: "2026-12-31T00:00:00Z" } };
  expect(check({ ...b, lines: [{ ...b.lines[0], settled }] })).toMatchObject({ stops: 0, lines: [{ answer: "needs", flags: [{ settled: { by: "Ana" } }] }] });
});
test("each rule carries official words, a source and the day it was read", () => {
  for (const f of [mail, ...Object.values(countries)]) {
    expect(f.checked).toMatch(/^\d{4}-\d\d-\d\d$/);
    for (const r of f.rules) { expect([r.id, r.quote.length > 5, (r.source ?? f.source).startsWith("https://pe.usps.com/")]).toEqual([r.id, true, true]); for (const g of ["en", "es", "tl"] as const) expect(r.say[g].length).toBeGreaterThan(5); }
  }
});
test("goods we leave off the website are still caught by the check", () => {
  const stops = (text: string, country: Box["country"]) => check(box(text, { country })).lines.map((l) => l.answer);
  expect([stops("1 poker set", "PH"), stops("1 poker set", "DO")]).toEqual([["needs"], ["needs"]]);
  for (const c of Object.keys(countries) as Box["country"][]) expect([c, stops("1 lottery ticket", c)]).toEqual([c, ["stop"]]);
});
