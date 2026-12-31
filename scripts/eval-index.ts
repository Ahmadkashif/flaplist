// Measures the optional code search on words it has not seen. Needs the same two files as `npm run reference`:
//   node --disable-warning=ExperimentalWarning scripts/eval-index.ts FILE.zip FILE.json
// Half of the UK word list goes into the index. The other half is asked, and the UK's own heading is the answer.
import Database from "better-sqlite3";
import { strFromU8, unzipSync } from "fflate";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { goodOf, match } from "../src/engine/list.ts";
import { fill, readScheduleB, readWords, schema, searchCodes } from "../src/engine/tariff.ts";

const [zipFile, wordFile, half = "held"] = process.argv.slice(2);
if (!zipFile || !wordFile) throw new Error("Give the Census zip file and the UK word file.");
const zip = unzipSync(readFileSync(zipFile)), codes = readScheduleB(strFromU8(zip[Object.keys(zip).find((n) => /econcord\.txt$/i.test(n))!], true));
const all = readWords(JSON.parse(readFileSync(wordFile, "utf8"))), known = new Set(codes.map((c) => c.code.slice(0, 4)));
const inDev = (w: string) => createHash("sha256").update(w).digest()[0] % 2 === 0;
const home = new Set("04 08 09 11 15 16 17 18 19 20 21 22 30 33 34 39 42 48 49 61 62 63 64 65 66 67 69 70 71 73 76 82 84 85 90 91 92 94 95 96".split(" "));
const dev = all.filter((w) => inDev(w.say)), rest = all.filter((w) => !inDev(w.say));
// Asked: chapters that hold things families send. A word can have several right headings.
const asked = new Map<string, Set<string>>();
for (const w of half === "dev" ? dev : rest) { const h = w.code.slice(0, 4); if (home.has(h.slice(0, 2)) && known.has(h)) asked.set(w.say, (asked.get(w.say) ?? new Set()).add(h)); }
const make = (words: typeof all) => { const db = new Database(":memory:"); db.exec(schema); fill(db, codes, words); return db; };
const plain = make([]), index = make(half === "dev" ? rest : dev);
const score = (f: (q: string) => string[]) => { let one = 0, five = 0, none = 0; for (const [q, right] of asked) { const got = f(q); if (!got.length) none++; if (right.has(got[0])) one++; if (got.slice(0, 5).some((g) => right.has(g))) five++; } return { first: one, "in first five": five, "no answer": none }; };
const heads = (db: Database.Database, useWords: boolean) => (q: string) => [...new Set(searchCodes(db, q, { limit: 25, useWords }).map((c) => c.code.slice(0, 4)))];
const own = (q: string) => { const g = goodOf(match(q).id); return !g ? [] : [...new Set((typeof g.code === "string" ? [g.code] : g.code.map((c) => c[1])).map((c) => c.slice(0, 4)))]; };
console.log(`${asked.size} words asked (${half === "dev" ? "tuning half" : "half never used for tuning"})`);
console.table({ "Search in the official text only": score(heads(plain, false)), "Our 248 goods only": score(own), "The optional index": score(heads(index, true)), "Our goods, then the index": score((q) => (match(q).sure ? [...new Set([...own(q), ...heads(index, true)(q)])] : heads(index, true)(q))) });
