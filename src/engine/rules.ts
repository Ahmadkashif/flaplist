import DO from "../../rules/DO.json" with { type: "json" };
import GH from "../../rules/GH.json" with { type: "json" };
import GT from "../../rules/GT.json" with { type: "json" };
import JM from "../../rules/JM.json" with { type: "json" };
import MX from "../../rules/MX.json" with { type: "json" };
import PH from "../../rules/PH.json" with { type: "json" };
import mailFile from "../../rules/mail.json" with { type: "json" };
import type { Say, Tag } from "./types.ts";

/** stop: can't go. need: goes with a paper or permission. ask: the words are unclear, a person decides. limit: only so much. */
export type Level = "stop" | "need" | "ask" | "limit";
export type Rule = {
  id: string; level: Level; quote: string; say: Say; source?: string;
  /** Applies when the thing has any of these tags, or is one of these goods. */
  tags?: Tag[]; goods?: string[];
  /** And has all of these, and none of those. */
  also?: Tag[]; unless?: Tag[];
  max?: { pieces?: number; gramsEach?: number; grams?: number };
};
export type Note = { quote: string; say: Say };
export type CountryId = "PH" | "MX" | "GT" | "DO" | "JM" | "GH";
export type Country = { id: CountryId; name: string; checked: string; source: string; maxLb: number; contact: Note | null; notes: Note[]; values?: (Note & { over: number; level: "need" | "note" })[]; rules: Rule[] };

export const countries = Object.fromEntries([PH, MX, GT, DO, JM, GH].map((c) => [c.id, c])) as unknown as Record<CountryId, Country>;
/** The name in a sentence, in the family's language: "to the Philippines", "a Filipinas". */
const own: Record<CountryId, Say> = {
  PH: { en: "the Philippines", es: "Filipinas", tl: "Pilipinas" }, MX: { en: "Mexico", es: "México", tl: "Mexico" }, GT: { en: "Guatemala", es: "Guatemala", tl: "Guatemala" },
  DO: { en: "the Dominican Republic", es: "República Dominicana", tl: "Dominican Republic" }, JM: { en: "Jamaica", es: "Jamaica", tl: "Jamaica" }, GH: { en: "Ghana", es: "Ghana", tl: "Ghana" },
};
export const placeName = (c: { id: string }, lang: keyof Say = "en") => own[c.id as CountryId][lang];
export const mail = mailFile as unknown as Pick<Country, "checked" | "source" | "rules">;
export const isCountry = (s: string): s is CountryId => s in countries;
const byId = new Map<string, Rule & { source: string; checked: string }>();
for (const f of [mail, ...Object.values(countries)]) for (const r of f.rules) byId.set(r.id, { ...r, source: r.source ?? f.source, checked: f.checked });
export const ruleOf = (id: string) => byId.get(id);
