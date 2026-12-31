import { z } from "zod";
import { asks } from "../engine/asks.ts";
import { goodOf } from "../engine/list.ts";
import { isCountry, ruleOf, type CountryId } from "../engine/rules.ts";
import { nobody, type Person } from "./book.ts";

const text = (max: number) => z.string().trim().max(max, "That is too long");
const keys = Object.keys(nobody) as (keyof Person)[];
const person = z.object(Object.fromEntries(keys.map((k) => [k, text(k.startsWith("address") ? 120 : 80).optional()])) as Record<keyof Person, z.ZodOptional<z.ZodString>>)
  .refine((p) => !p.email || /^\S+@\S+\.\S+$/.test(p.email), "Check the email address");
const country = z.string().refine(isCountry, "We only know the rules for the Philippines, Mexico, Guatemala, the Dominican Republic, Jamaica and Ghana. For any other country use the postal service's own list.") as unknown as z.ZodType<CountryId>;
const lang = z.enum(["en", "es", "tl"]);
const grams = z.number().int().min(1).max(100_000, "That is over 220 lb. Check the weight.");

const fields = {
  country, service: z.enum(["priority", "packet"]), kind: z.enum(["gift", "sale"]), lang, sender: person, receiver: person,
  box_grams: grams.nullable(), size: text(40), if_undelivered: z.enum(["return", "abandon"]), note: text(2000),
};
export const NewBox = z.object({ country, lang: lang.default("en"), kind: fields.kind.default("gift"), service: fields.service.default("priority"), sender: person.default({}), receiver: person.default({}), text: text(10_000).default("") });
export const BoxChange = z.object({
  ...fields,
  status: z.enum(["open", "ready", "sent", "delivered", "held", "returned"]),
  on: z.iso.date("Give a real date"),
  why: text(1000),
  /** The lines customs named, when it held or returned the box. */
  things: z.array(z.string().max(40)).max(200),
}).partial();

const answers = z.record(z.string(), z.string().max(40)).refine((a) => Object.entries(a).every(([q, v]) => q in asks && asks[q as keyof typeof asks].choices.some((c) => c.id === v)), "Pick one of the answers");
export const lineFields = {
  good: z.string().refine((g) => !!goodOf(g), "Pick one from the list").nullable(), answers, text: text(200),
  code: z.string().trim().transform((s) => s.replace(/[.\s]/g, "")).refine((s) => s === "" || /^\d{6}(\d{2,4})?$/.test(s), "A tariff code has six digits").transform((s) => s.slice(0, 6)),
  quantity: z.number().int("Give a whole number").min(1, "At least one").max(999, "At most 999 on one line"),
  grams: grams.nullable(), cents: z.number().int().min(0).max(100_000_00, "Check the value").nullable(), origin: text(60), sure: z.literal(true),
};
export const LineChange = z.object({
  ...lineFields,
  settle: z.object({ rule: z.string().refine((r) => !!ruleOf(r), "We don't know that rule"), how: z.enum(["paper", "not-this", "told"]), why: text(300).min(3, "Say why, in a few words") }),
  unsettle: z.string().max(60),
}).partial();
/** What a family may do from their phone. No tariff codes, no decisions about rules, no names or addresses. */
export const FamilyMove = z.discriminatedUnion("do", [
  z.object({ do: z.literal("add"), text: text(5000).min(2, "Write what is in the box") }),
  z.object({ do: z.literal("change"), line: z.string().max(40), change: z.object({ good: lineFields.good, answers, quantity: lineFields.quantity, cents: lineFields.cents, origin: lineFields.origin, sure: lineFields.sure }).partial() }),
  z.object({ do: z.literal("remove"), line: z.string().max(40) }),
  z.object({ do: z.literal("restore"), line: z.string().max(40) }),
  z.object({ do: z.literal("lang"), lang }),
  z.object({ do: z.literal("done") }),
]);
