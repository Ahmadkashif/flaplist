import { goods } from "@/engine/goods";
import { codeOf, match, plain } from "@/engine/list";
import { api } from "@/server/api";
import { findCodes } from "@/server/reference";

/** Things from our own list, and official codes when the owner has fetched the lists. */
export const GET = api(({ req }) => {
  const q = plain((new URL(req.url).searchParams.get("q") ?? "").slice(0, 80));
  if (q.length < 2) return { goods: [], codes: [] };
  const best = match(q), first = [best.id, ...best.others];
  const hit = goods.filter((g) => first.includes(g.id) || [g.name.en, g.name.es, g.name.tl, ...g.words].some((w) => plain(w).split(" ").some((x) => x.startsWith(q)) || plain(w).includes(q)));
  hit.sort((a, b) => (first.indexOf(b.id) >= 0 ? 1 : 0) - (first.indexOf(a.id) >= 0 ? 1 : 0) || a.name.en.length - b.name.en.length);
  return { goods: hit.slice(0, 8).map((g) => ({ id: g.id, name: g.name.en, es: g.name.es, tl: g.name.tl, code: codeOf(g, {}) ?? "" })), codes: findCodes(q) };
});
