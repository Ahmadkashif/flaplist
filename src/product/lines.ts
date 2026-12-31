import { randomBytes } from "node:crypto";
import type { z } from "zod";
import { toLines } from "../engine/check.ts";
import { answersIn, goodOf, hear } from "../engine/list.ts";
import { countries } from "../engine/rules.ts";
import { Oops } from "../server/errors.ts";
import { closed, type Line, linesOf, type ParcelRow } from "./book.ts";
import type { LineChange } from "./input.ts";

type Part = Pick<ParcelRow, "lines" | "removed">;
const id = () => randomBytes(5).toString("hex");
const MAX = 120;
export const newLines = (text: string): Line[] => toLines(hear(text), id);
const pack = (lines: Line[], removed: Line[]) => ({ lines: JSON.stringify(lines), removed: JSON.stringify(removed.slice(0, 30)) });
const removedOf = (r: Part) => JSON.parse(r.removed) as Line[];

export function canEdit(r: ParcelRow) {
  if (closed(r)) throw new Oops(409, `Box ${r.number} was already sent. Copy it to make a new one.`, "sent");
}
export function addText(r: Part, text: string) {
  const fresh = newLines(text), lines = linesOf(r);
  if (!fresh.length) throw new Oops(400, "Write what is in the box, one thing on each line.");
  if (lines.length + fresh.length > MAX) throw new Oops(400, `A box can hold ${MAX} lines. Start another box for the rest.`);
  return { ...pack([...lines, ...fresh], removedOf(r)), added: fresh.map((l) => l.id) };
}
const find = (lines: Line[], line: string) => {
  const at = lines.findIndex((l) => l.id === line);
  if (at < 0) throw new Oops(404, "That line is not in the box any more. Reload the page.", "not_found");
  return at;
};
/** Changes one line. A decision about a rule was made for the thing as it was, so it goes when the thing changes. */
export function changeLine(r: Part, line: string, c: z.infer<typeof LineChange>, by: string, at = new Date().toISOString()) {
  const lines = linesOf(r), k = find(lines, line), old = lines[k], next: Line = { ...old, settled: { ...old.settled } };
  if (c.good !== undefined && c.good !== old.good) {
    const g = goodOf(c.good);
    Object.assign(next, { good: c.good, answers: g ? answersIn(g, old.said) : {}, text: "", code: "" });
    if (g && (old.usual || !old.grams)) Object.assign(next, { grams: g.grams, usual: true });
    delete next.unsure;
  }
  if (c.answers) { next.answers = { ...next.answers, ...c.answers } as Line["answers"]; if (!c.code) next.code = ""; }
  if (c.text !== undefined) next.text = c.text;
  if (c.code !== undefined) next.code = c.code;
  if (c.quantity !== undefined) next.quantity = c.quantity;
  if (c.grams !== undefined) { next.grams = c.grams; delete next.usual; }
  if (c.cents !== undefined) next.cents = c.cents;
  if (c.origin !== undefined) next.origin = c.origin;
  if (c.sure || c.text) delete next.unsure;
  if (next.good !== old.good || JSON.stringify(next.answers) !== JSON.stringify(old.answers) || next.text !== old.text) next.settled = {};
  if (c.settle) next.settled[c.settle.rule] = { how: c.settle.how, why: c.settle.why, by, at };
  if (c.unsettle) delete next.settled[c.unsettle];
  lines[k] = next;
  return { ...pack(lines, removedOf(r)), before: old, after: next };
}
export function removeLine(r: Part, line: string) {
  const lines = linesOf(r), [gone] = lines.splice(find(lines, line), 1);
  return { ...pack(lines, [gone, ...removedOf(r)]), gone };
}
export function restoreLine(r: Part, line: string) {
  const removed = removedOf(r), [back] = removed.splice(find(removed, line), 1);
  return { ...pack([...linesOf(r), back], removed), back };
}
/** Puts one country of origin on every line that has none. */
export function fillOrigin(r: Part, origin: string) {
  return pack(linesOf(r).map((l) => (l.origin ? l : { ...l, origin })), removedOf(r));
}
/** A copy for the next box: same things, but a person looks at each decision again. */
export const copyLines = (r: Part) => JSON.stringify(linesOf(r).map((l) => ({ ...l, id: id(), settled: {} })));
/** Decisions about one country's rules mean nothing in another. */
export function forCountry(r: Part, country: ParcelRow["country"]) {
  const other = new Set(Object.values(countries).filter((c) => c.id !== country).flatMap((c) => c.rules.map((x) => x.id)));
  return JSON.stringify(linesOf(r).map((l) => ({ ...l, settled: Object.fromEntries(Object.entries(l.settled).filter(([k]) => !other.has(k))) })));
}
