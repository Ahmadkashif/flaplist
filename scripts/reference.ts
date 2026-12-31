// Fetches two public lists and builds reference.db in your data folder. Run it once at setup, and again each January when the codes change.
//   npm run reference                                     downloads both, about 4 MB
//   npm run reference -- --codes FILE.zip --words FILE.json    uses files you already downloaded
import Database from "better-sqlite3";
import { strFromU8, unzipSync } from "fflate";
import { mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import { fill, readScheduleB, readWords, schema } from "../src/engine/tariff.ts";
import { referencePath } from "../src/server/reference.ts";

const year = new Date().getUTCFullYear();
const codesOf = (y: number) => `https://www.census.gov/foreign-trade/schedules/b/${y}/sbsdf.zip`;
const WORDS = "https://www.trade-tariff.service.gov.uk/api/v2/search_references";
const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1]; };
async function get(link: string, file: string | undefined, what: string): Promise<Uint8Array> {
  if (file) return readFileSync(file);
  const res = await fetch(link, { headers: { "user-agent": "reference-setup/1.0" } });
  if (!res.ok) throw new Error(`${what} did not open (${res.status}): ${link}`);
  return new Uint8Array(await res.arrayBuffer());
}
// In the first days of January the new year's file may not be out yet, so last year's is used.
const zip = unzipSync(await get(codesOf(year), arg("codes"), "The Census Bureau's list").catch(() => get(codesOf(year - 1), undefined, "The Census Bureau's list")));
const name = Object.keys(zip).find((n) => /econcord\.txt$/i.test(n));
if (!name) throw new Error("The Census file has changed: there is no econcord.txt in it.");
const codes = readScheduleB(strFromU8(zip[name], true)), words = readWords(JSON.parse(strFromU8(await get(WORDS, arg("words"), "The UK word list"))));
if (codes.length < 4000 || words.length < 4000) throw new Error(`Only ${codes.length} codes and ${words.length} words were read, so the old file is kept. The layout may have changed.`);

const path = referencePath(), work = `${path}.new`, today = new Date().toISOString().slice(0, 10);
mkdirSync(dirname(path), { recursive: true });
rmSync(work, { force: true });
const db = new Database(work);
db.pragma("journal_mode = OFF");
db.exec(schema);
fill(db, codes, words);
const src = db.prepare("insert into source values (?, ?, ?, ?, ?, ?)");
src.run("codes", `US Census Bureau, Schedule B ${year}`, "https://www.census.gov/foreign-trade/schedules/b/index.html", "US government work, public domain in the United States", today, codes.length);
src.run("words", "UK Trade Tariff, search references", WORDS, "Contains public sector information licensed under the Open Government Licence v3.0", today, words.length);
db.close();
renameSync(work, path);
console.log(`${codes.length} six-digit codes and ${words.length} everyday words saved in ${path}`);
