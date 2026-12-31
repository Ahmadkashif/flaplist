import type { Database } from "better-sqlite3";
import { plain } from "./list.ts";

/** Everyday word from the UK list, and the heading (4 digits) or code (6 digits) it stands for. */
export type Word = { say: string; code: string };
export type Code = { code: string; name: string };
export const schema = `
create table source (id text primary key, name text not null, link text not null, license text not null, fetched text not null, rows integer not null);
create table code (code text primary key, name text not null);
create table word (say text not null, code text not null);
create virtual table find using fts5(code unindexed, name, words, tokenize = 'porter unicode61');
create index word_say on word (say);`;

/** The Census Bureau's Schedule B text file has fixed columns: ten digits, then a short and a long description. */
export function readScheduleB(text: string): Code[] {
  const names = new Map<string, Set<string>>();
  for (const line of text.split(/\r?\n/)) {
    if (!/^\d{10}/.test(line)) continue;
    const code = line.slice(0, 6), name = line.slice(69, 219).trim() || line.slice(14, 65).trim();
    if (code.startsWith("98") || code.startsWith("99")) continue;
    names.set(code, (names.get(code) ?? new Set()).add(name));
  }
  return [...names].map(([code, set]) => ({ code, name: [...set].slice(0, 6).join("; ").slice(0, 400) }));
}
export function readWords(json: { data: { attributes: { title: string; goods_nomenclature_item_id: string; referenced_class: string } }[] }): Word[] {
  return json.data.map((x) => x.attributes).filter((a) => a.referenced_class !== "Chapter" && a.title?.trim())
    .map((a) => ({ say: plain(a.title), code: a.goods_nomenclature_item_id.slice(4, 6) === "00" ? a.goods_nomenclature_item_id.slice(0, 4) : a.goods_nomenclature_item_id.slice(0, 6) }));
}
export function fill(db: Database, codes: Code[], words: Word[]) {
  const c = db.prepare("insert or ignore into code values (?, ?)"), w = db.prepare("insert into word values (?, ?)"), f = db.prepare("insert into find values (?, ?, ?)");
  const by = new Map<string, string[]>();
  for (const x of words) by.set(x.code, [...(by.get(x.code) ?? []), x.say]);
  db.transaction(() => {
    for (const x of codes) { c.run(x.code, x.name); f.run(x.code, x.name, [...(by.get(x.code) ?? []), ...(by.get(x.code.slice(0, 4)) ?? [])].join("; ")); }
    for (const x of words) w.run(x.say, x.code);
  })();
}
const tokens = (q: string) => [...new Set(plain(q).split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !/^(the|of|for|and|with|in|to|or|an)$/.test(t)))].slice(0, 12);

/** Codes for a few plain words, best first: an exact everyday word, then every word found, then any word found. */
export function searchCodes(db: Database, q: string, { limit = 8, useWords = true } = {}): Code[] {
  const t = tokens(q);
  if (!t.length) return [];
  const out = new Map<string, Code>(), put = (rows: Code[]) => { for (const r of rows) if (out.size < limit && !out.has(r.code)) out.set(r.code, { code: r.code, name: r.name }); };
  const cols = useWords ? "" : "{name} : ", weights = useWords ? "0, 1.0, 1.6" : "0, 1.0, 0";
  const run = (match: string, where = "", args: string[] = []) => db.prepare(`select f.code, c.name from find f join code c on c.code = f.code where find match ? ${where} order by bm25(find, ${weights}), f.code limit ?`).all(match, ...args, limit) as Code[];
  const all = t.map((x) => `"${x}"`).join(" "), any = t.map((x) => `"${x}"`).join(" OR ");
  if (useWords) for (const { code } of db.prepare("select distinct code from word where say = ? order by length(code) desc limit 3").all(plain(q)) as { code: string }[])
    put(code.length === 6 ? (db.prepare("select code, name from code where code = ?").all(code) as Code[]) : run(`${cols}(${any})`, "and f.code like ?", [`${code}%`]));
  put(run(`${cols}(${all})`)); put(run(`${cols}(${any})`));
  return [...out.values()];
}
