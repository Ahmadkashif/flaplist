import Database from "better-sqlite3";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { type Code, searchCodes } from "../engine/tariff.ts";
import { env } from "./env.ts";

/** Made by `npm run reference` on the owner's own machine. It is never part of the product's files. */
export const referencePath = () => join(env.dataDir, "reference.db");
export type Source = { id: string; name: string; link: string; license: string; fetched: string; rows: number };
let open: { db: Database.Database; made: number } | null = null;

function reference() {
  const path = referencePath();
  if (!existsSync(/*turbopackIgnore: true*/ path)) return null;
  const made = statSync(/*turbopackIgnore: true*/ path).mtimeMs;
  if (open?.made !== made) { open?.db.close(); open = { db: new Database(path, { readonly: true }), made }; }
  return open!.db;
}
export const referenceSources = (): Source[] => reference()?.prepare("select * from source order by id").all() as Source[] | undefined ?? [];
/** Null when the lists were never fetched. */
export const findCodes = (q: string): Code[] | null => { const db = reference(); return db ? searchCodes(db, q) : null; };
/** The official text for a code, or null when the code isn't in the list. Undefined when there is no list. */
export const codeText = (code: string): string | null | undefined => { const db = reference(); return db ? ((db.prepare("select name from code where code = ?").get(code) as { name: string } | undefined)?.name ?? null) : undefined; };
