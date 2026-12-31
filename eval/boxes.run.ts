import { check, toLines } from "../src/engine/check.ts";
import { hear } from "../src/engine/list.ts";
import type { CountryId } from "../src/engine/rules.ts";
import { boxes } from "./boxes.ts";

const short = { go: "g", needs: "n", stop: "s" } as const;
export function runBoxes() {
  let right = 0, total = 0, whole = 0;
  const wrong: string[] = [];
  for (const [i, [country, list, want]] of boxes.entries()) {
    const lines = toLines(hear(list)), res = check({ country: country as CountryId, service: "priority", kind: "gift", contact: "555-0100", boxGrams: null, lines });
    const w = want.split(" "), got = res.lines.map((l) => short[l.answer]);
    if (got.length !== w.length) wrong.push(`box ${i + 1}: ${got.length} lines, want ${w.length}`);
    w.forEach((x, k) => { total++; if (got[k] === x) right++; else wrong.push(`box ${i + 1} ${country} "${lines[k]?.said}" (${lines[k]?.good}): got ${got[k]} ${res.lines[k]?.flags.map((f) => f.rule)}, by hand ${x}`); });
    if (got.join(" ") === want) whole++;
  }
  return { boxes: boxes.length, whole, lines: total, right, wrong };
}

