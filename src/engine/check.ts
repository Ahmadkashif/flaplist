import { asks } from "./asks.ts";
import { codeOf, describe, goodOf, match, missing, tagsOf } from "./list.ts";
import { countries, type CountryId, type Level, mail, placeName, type Rule, ruleOf } from "./rules.ts";
import type { Answers, AskId, Say, Tag } from "./types.ts";

export type Service = "priority" | "packet";
/** What the clerk decided about one rule on one line, and why. */
export type Settled = Record<string, { how: "paper" | "not-this" | "told"; why: string; by: string; at: string }>;
export type Line = {
  id: string; said: string; good: string | null; answers: Answers;
  /** The clerk's own words, when they changed ours. */
  text: string; code: string;
  quantity: number;
  /** Weight and value of one. */
  grams: number | null; cents: number | null;
  origin: string;
  settled: Settled;
  /** True until a person says our reading is right. */
  unsure?: boolean;
  /** True while the weight is our usual figure and nobody weighed it. */
  usual?: boolean;
};
export type Box = { country: CountryId; service: Service; kind: "gift" | "sale"; contact: string; boxGrams: number | null; lines: Line[] };
export type Flag = { rule: string; level: Level; say: Say; quote: string; source: string; checked: string; settled?: Settled[string] };
export type Gap = "sure" | "what" | "vague" | "code" | "weight" | "value" | "quantity" | "origin" | AskId;
export type LineCheck = { id: string; description: string; code: string; tags: Tag[]; gaps: Gap[]; flags: Flag[]; answer: "go" | "needs" | "stop" };
export type BoxFlag = { id: string; level: Level | "note"; say: Say; quote?: string; source?: string };
export type Result = { lines: LineCheck[]; box: BoxFlag[]; grams: number; cents: number; ready: boolean; stops: number; open: number };

export const LB = 453.59237;
const IMM = "https://pe.usps.com/text/imm/";
const pounds = (g: number) => (g / LB).toFixed(1);

const applies = (r: Rule, good: string | null, tags: Set<Tag>) =>
  ((r.tags?.some((t) => tags.has(t)) ?? false) || (good !== null && (r.goods?.includes(good) ?? false))) &&
  (r.also ?? []).every((t) => tags.has(t)) && !(r.unless ?? []).some((t) => tags.has(t));

/** A description the postal service would take: our own words, or the clerk's, but never a word that says nothing. */
export function vagueText(text: string): boolean {
  const m = match(text);
  return text.trim().length < 3 || (m.id === null && m.vague !== null && text.trim().split(/\s+/).length <= 3);
}

export function checkLine(l: Line, box: Pick<Box, "country">, sameTag: (t: Tag) => { pieces: number; grams: number; heaviest: number }): LineCheck {
  const good = goodOf(l.good), gaps: Gap[] = [];
  const description = l.text.trim() || (good && missing(good, l.answers).length === 0 ? describe(good, l.answers) : good ? describe(good, l.answers) : l.said);
  const code = l.code || (good ? codeOf(good, l.answers) ?? "" : "");
  if (l.unsure) gaps.push("sure");
  if (good && !l.text.trim()) gaps.push(...missing(good, l.answers));
  if (!good && !l.text.trim()) gaps.push(match(l.said).vague ? "vague" : "what");
  else if (l.text.trim() && vagueText(l.text)) gaps.push("vague");
  if (!/^\d{6}$/.test(code)) gaps.push("code");
  if (!Number.isInteger(l.quantity) || l.quantity < 1) gaps.push("quantity");
  if (!l.grams || l.grams <= 0) gaps.push("weight");
  if (l.cents === null || l.cents <= 0) gaps.push("value");
  if (!l.origin.trim()) gaps.push("origin");

  // A line in the clerk's own words is still held to what those words are.
  const own = good ?? goodOf(match(`${l.text} ${l.said}`).id);
  const tags = new Set<Tag>(own ? tagsOf(own, l.answers) : []);
  if (tags.has("lithium") && /\b(used|usad[oa]s?|gamit na|luma|old|second ?hand)\b/i.test(`${l.said} ${l.text}`) && l.answers.state !== "new") tags.add("used");
  const flags: Flag[] = [];
  for (const r of [...mail.rules, ...countries[box.country].rules]) {
    if (!applies(r, own?.id ?? null, tags)) continue;
    if (r.level === "limit") {
      const have = sameTag(r.tags![0]);
      const over = (r.max?.pieces !== undefined && have.pieces > r.max.pieces) || (r.max?.gramsEach !== undefined && have.heaviest > r.max.gramsEach) || (r.max?.grams !== undefined && have.grams > r.max.grams);
      if (!over) continue;
    }
    const full = ruleOf(r.id)!;
    flags.push({ rule: r.id, level: r.level, say: r.say, quote: r.quote, source: full.source, checked: full.checked, settled: l.settled[r.id] });
  }
  // The country's own stop makes a softer note about the same thing pointless.
  const stopped = flags.some((f) => f.level === "stop" && !f.settled);
  const answer = stopped ? "stop" : flags.length > 0 ? "needs" : "go";
  return { id: l.id, description, code, tags: [...tags], gaps, flags, answer };
}

export function check(box: Box): Result {
  const c = countries[box.country], out: BoxFlag[] = [];
  const tagged = box.lines.map((l) => { const g = goodOf(l.good) ?? goodOf(match(`${l.text} ${l.said}`).id); return { l, tags: new Set<Tag>(g ? tagsOf(g, l.answers) : []) }; });
  const sameTag = (t: Tag) => {
    const same = tagged.filter((x) => x.tags.has(t)).map((x) => x.l);
    return { pieces: same.reduce((n, l) => n + l.quantity, 0), grams: same.reduce((n, l) => n + l.quantity * (l.grams ?? 0), 0), heaviest: Math.max(0, ...same.map((l) => l.grams ?? 0)) };
  };
  const lines = box.lines.map((l) => checkLine(l, box, sameTag));
  const inside = box.lines.reduce((n, l) => n + l.quantity * (l.grams ?? 0), 0);
  const grams = Math.max(inside, box.boxGrams ?? 0), cents = box.lines.reduce((n, l) => n + l.quantity * (l.cents ?? 0), 0);

  const lb = box.service === "packet" ? 4 : c.maxLb;
  if (grams > lb * LB) out.push({ id: "weight", level: "stop", source: c.source, quote: `Weight Limit: ${lb} lbs.`, say: {
    en: `The box weighs ${pounds(grams)} lb. The limit is ${lb} lb${box.service === "packet" ? " for the small packet" : ` to ${placeName(c)}`}. Take something out or make two boxes.`,
    es: `La caja pesa ${pounds(grams)} lb. El límite es ${lb} lb. Saque algo o haga dos cajas.`,
    tl: `${pounds(grams)} lb ang kahon. ${lb} lb ang limit. Magbawas o gawing dalawang kahon.` } });
  if (box.boxGrams !== null && box.boxGrams < inside) out.push({ id: "scale", level: "stop", say: {
    en: `The things add up to ${pounds(inside)} lb, but the scale says ${pounds(box.boxGrams)} lb. Check the weights.`, es: `Las cosas suman ${pounds(inside)} lb, pero la báscula dice ${pounds(box.boxGrams)} lb. Revise los pesos.`, tl: `${pounds(inside)} lb ang kabuuan ng laman, pero ${pounds(box.boxGrams)} lb sa timbangan. Tingnan ang mga timbang.` } });
  if (box.service === "packet" && cents > 40000) out.push({ id: "packet-value", level: "stop", source: `${IMM}immc1_009.htm`, quote: "Items over $400 must be mailed using Global Express Guaranteed service, Priority Mail Express International service, or Priority Mail International service.", say: {
    en: "The box is worth more than $400, so it can't go as a small packet. Use Priority Mail International.", es: "La caja vale más de $400, así que no puede ir como paquete pequeño. Use Priority Mail International.", tl: "Mahigit $400 ang halaga, kaya hindi puwede sa small packet. Gamitin ang Priority Mail International." } });
  // Goods under one code add up toward the export filing line.
  const byCode = new Map<string, number>();
  lines.forEach((x, i) => { if (x.code) byCode.set(x.code, (byCode.get(x.code) ?? 0) + box.lines[i].quantity * (box.lines[i].cents ?? 0)); });
  if ([...byCode.values()].some((v) => v > 250000)) out.push({ id: "filing", level: "need", source: "https://www.ecfr.gov/current/title-15/subtitle-B/chapter-I/part-30/subpart-D/section-30.37", say: {
    en: "More than $2,500 of one kind of goods. The sender may have to file an export record with the US government first.", es: "Más de $2,500 de un mismo tipo de artículo. Quien manda quizá deba registrar la exportación ante el gobierno de EE. UU.", tl: "Mahigit $2,500 ng iisang uri ng gamit. Maaaring kailangang magsumite muna ang nagpadala ng export record sa gobyerno ng US." } });
  const cells = sameTag("lithium").pieces;
  if (cells > 2) out.push({ id: "lithium-count", level: "stop", source: `${IMM}immc1_014.htm`, quote: "Each shipment may contain a maximum of four lithium cells or two lithium batteries.", say: {
    en: `${cells} things with a lithium battery. One box may hold two lithium batteries. Split it into more boxes.`, es: `${cells} cosas con batería de litio. Una caja puede llevar dos baterías. Divídala en más cajas.`, tl: `${cells} gamit na may lithium na baterya. Dalawang baterya lang sa isang kahon. Hatiin sa ibang kahon.` } });
  const over = c.values?.find((v) => cents > v.over * 100);
  if (over) out.push({ id: `value-${over.over}`, level: over.level, say: over.say, quote: over.quote, source: c.source });
  if (c.contact && !box.contact.trim()) out.push({ id: "contact", level: "need", say: c.contact.say, quote: c.contact.quote, source: c.source });
  for (const [i, n] of c.notes.entries()) out.push({ id: `note-${i}`, level: "note", say: n.say, quote: n.quote, source: c.source });

  const stops = lines.filter((x) => x.answer === "stop").length + out.filter((b) => b.level === "stop").length;
  const open = lines.reduce((n, x) => n + (x.gaps.length > 0 ? 1 : 0) + x.flags.filter((f) => f.level !== "stop" && !f.settled).length, 0) + out.filter((b) => b.id === "contact").length;
  return { lines, box: out, grams, cents, stops, open, ready: box.lines.length > 0 && stops === 0 && open === 0 };
}

/** Plain name for a gap, for the screens. */
export function gapSay(g: Gap): Say {
  const own: Partial<Record<Gap, Say>> = {
    sure: { en: "Did we read this right?", es: "¿Leímos bien?", tl: "Tama ba ang basa namin?" },
    what: { en: "What is it?", es: "¿Qué es?", tl: "Ano ito?" },
    vague: { en: "Say exactly what it is", es: "Diga exactamente qué es", tl: "Sabihin kung ano talaga ito" },
    code: { en: "Tariff code", es: "Código arancelario", tl: "Tariff code" },
    weight: { en: "Weight", es: "Peso", tl: "Timbang" }, value: { en: "Value", es: "Valor", tl: "Halaga" },
    quantity: { en: "How many", es: "Cuántos", tl: "Ilan" }, origin: { en: "Where it was made", es: "Dónde se hizo", tl: "Saan ginawa" },
  };
  return own[g] ?? asks[g as AskId].say;
}

let n = 0;
/** Lines from what was heard. Weight starts at our usual figure, and the page says so. */
export function toLines(heard: ReturnType<typeof import("./list.ts").hear>, id = () => `l${++n}`): Line[] {
  return heard.map((h) => ({ id: id(), said: h.said, good: h.good, answers: h.answers, text: "", code: "", quantity: h.quantity, grams: h.grams ?? goodOf(h.good)?.grams ?? null, cents: h.cents, origin: "", settled: {}, ...(h.good && !h.sure ? { unsure: true } : {}), ...(h.grams === null && h.good ? { usual: true } : {}) }));
}
