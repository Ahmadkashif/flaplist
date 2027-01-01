import { asks } from "../engine/asks.ts";
import type { Gap } from "../engine/check.ts";
import { gapSay } from "../engine/check.ts";
import { goodOf, match } from "../engine/list.ts";
import type { Lang } from "../engine/types.ts";
import { showMoney, showWeight } from "../engine/weight.ts";
import { codeText } from "../server/reference.ts";
import { dayOf } from "../server/zone.ts";
import type { Line, OpenParcel, ParcelRow } from "./book.ts";

/** What a screen needs about a line, as plain data. The rules and the list of goods stay on the server. */
export type Choice = { id: string; en: string; own: string };
export type AskView = { id: Gap; en: string; own: string; choices: Choice[] };
export type FlagView = { rule: string; level: "stop" | "need" | "ask" | "limit"; en: string; own: string; quote: string; source: string; checked: string; settled?: { how: string; why: string; by: string; on: string } };
export type LineView = {
  id: string; said: string; name: string; english: string; description: string; code: string; codeText: string | null | undefined; own: boolean;
  quantity: number; weight: string; usual: boolean; value: string; origin: string; unsure: boolean; vague: boolean;
  asks: AskView[]; answered: AskView[]; given: Record<string, string>; gaps: Gap[]; guesses: { id: string; name: string; own: string }[];
  flags: FlagView[]; answer: "go" | "needs" | "stop"; done: boolean; trouble: { box: number; how: string; why: string; on: string }[];
};

const askView = (id: keyof typeof asks, lang: Lang): AskView => ({ id, en: asks[id].say.en, own: asks[id].say[lang], choices: asks[id].choices.map((c) => ({ id: c.id, en: c.say.en, own: c.say[lang] })) });
export function lineViews(o: OpenParcel): LineView[] {
  const lang = o.row.lang;
  return o.lines.map((l: Line, i) => {
    const r = o.result.lines[i], g = goodOf(l.good), m = !g || l.unsure ? match(l.said) : null;
    return {
      id: l.id, said: l.said, name: g ? g.name[lang] : "", english: g ? g.name.en : "", description: r.description, code: r.code, codeText: r.code ? codeText(r.code) : undefined, own: !!l.text,
      quantity: l.quantity, weight: l.grams ? showWeight(l.grams) : "", usual: !!l.usual, value: l.cents === null ? "" : showMoney(l.cents), origin: l.origin, unsure: !!l.unsure, vague: r.gaps.includes("vague"),
      asks: r.gaps.filter((x): x is keyof typeof asks => x in asks).map((x) => askView(x, lang)),
      answered: (g?.ask ?? []).filter((q) => l.answers[q]).map((q) => askView(q, lang)), given: l.answers as Record<string, string>, gaps: r.gaps,
      guesses: (m?.others ?? []).map((id) => ({ id, name: goodOf(id)!.name.en, own: goodOf(id)!.name[lang] })),
      flags: r.flags.map((f) => ({ rule: f.rule, level: f.level, en: f.say.en, own: f.say[lang], quote: f.quote, source: f.source, checked: f.checked, ...(f.settled ? { settled: { how: f.settled.how, why: f.settled.why, by: f.settled.by, on: dayOf({ id: o.row.workspace_id }, f.settled.at) } } : {}) })),
      answer: r.answer, done: r.gaps.length === 0 && r.flags.every((f) => f.settled),
      trouble: (o.trouble[l.id] ?? []).slice(0, 3).map((t) => ({ box: t.parcel_number, how: t.how, why: t.why, on: t.happened_on })),
    };
  });
}
export const gapWord = (g: Gap, lang: Lang) => gapSay(g)[lang];
export const removedOf = (r: ParcelRow) => (JSON.parse(r.removed) as Line[]).map((l) => ({ id: l.id, said: l.said }));
/** One short line about where a box stands. */
export function standing(o: OpenParcel): { word: string; tone: "go" | "needs" | "stop" | "past" } {
  const { status } = o.row, r = o.result;
  if (status === "delivered") return { word: "Delivered", tone: "go" };
  if (status === "held") return { word: "Held by customs", tone: "stop" };
  if (status === "returned") return { word: "Sent back", tone: "stop" };
  if (status === "sent") return { word: `Sent ${o.row.sent_on}`, tone: "past" };
  if (status === "ready") return { word: "Ready to go", tone: "go" };
  if (!o.lines.length) return { word: "Nothing listed yet", tone: "needs" };
  if (r.stops) return { word: `${r.stops} can't go`, tone: "stop" };
  if (r.open) return { word: `${r.open} to answer`, tone: "needs" };
  if (o.missing.length) return { word: "Names and addresses", tone: "needs" };
  return { word: "Read it back, then mark ready", tone: "go" };
}
