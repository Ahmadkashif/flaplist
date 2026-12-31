import { check, gapSay, toLines } from "../engine/check.ts";
import { hear } from "../engine/list.ts";
import { type CountryId, countries, placeName } from "../engine/rules.ts";

export type Quick = { said: string; description: string; code: string; quantity: number; tone: "go" | "ask" | "stop"; note: string };
/** Reads a list and checks it, without saving anything. Used on the home page, by the server and by the browser. */
export function quick(text: string, country: CountryId): Quick[] {
  const lines = toLines(hear(text)).slice(0, 25), r = check({ country, service: "priority", kind: "gift", contact: "yes", boxGrams: null, lines });
  return r.lines.map((l, i) => {
    // Value and country of origin come later, at the counter. Here only what the thing is.
    const gap = l.gaps.find((g) => !["value", "origin", "weight", "quantity"].includes(g)), flag = l.flags.find((f) => f.level === "stop") ?? l.flags[0];
    return {
      said: lines[i].said, quantity: lines[i].quantity, code: gap ? "" : l.code, description: gap === "what" || gap === "vague" || gap === "sure" ? "" : l.description,
      tone: flag?.level === "stop" ? "stop" : gap || flag ? "ask" : "go", note: flag?.level === "stop" ? flag.say.en : gap ? gapSay(gap).en : (flag?.say.en ?? `May go to ${placeName(countries[country])}.`),
    };
  });
}
