import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { from, to } from "./box";
import { Browser, type Person, signUp } from "./helpers";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp();
  const { box } = await p.ok("POST", "/api/boxes", { country: "PH", lang: "tl", sender: from, receiver: to, note: "", text: "2 T-shirt" });
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "parcel", id: box.id, do: what, ...extra });
  const token = tokenIn((await ask("make")).link.url);
  return { p, box, ask, token };
}
type Row = { id: string; number: number; lines: string; removed: string; lang: string; listed_at: string | null };
const answer = (token: string, move: unknown = { do: "lang", lang: "es" }, b = new Browser()) => b.post(`/api/shared/${token}`, move);
const row = (token: string) => openShare<Row>(token, "parcel", "10.9.9.9").row;
const title = (token: string) => row(token).number;

test("a family lists its own box from the link, and nothing else", async () => {
  const { p, box, token } = await shared();
  await p.ok("POST", "/api/boxes", { country: "MX", text: "private" });
  expect(token).toMatch(/^[\w-]{22}$/);
  expect((await answer(token, { do: "add", text: "3 tuwalya $5\n1 kape" })).status).toBe(200);
  const lines = () => JSON.parse(row(token).lines) as { id: string; said: string; answers: Record<string, string>; cents: number | null; code: string }[];
  expect(lines().map((l) => l.said)).toEqual(["2 T-shirt", "3 tuwalya $5", "1 kape"]);
  const shirt = lines()[0].id;
  expect((await answer(token, { do: "change", line: shirt, change: { answers: { who: "men" }, cents: 700, code: "999999" } })).status).toBe(200);
  expect(lines()[0]).toMatchObject({ answers: { who: "men" }, cents: 700, code: "" });
  expect((await answer(token, { do: "remove", line: shirt })).status).toBe(200);
  expect(lines()).toHaveLength(2);
  expect((await answer(token, { do: "restore", line: shirt })).status).toBe(200);
  expect(lines()).toHaveLength(3);
  // A family can't reach names, status or decisions.
  for (const move of [{ do: "ready" }, { do: "change", line: shirt, change: { settle: { rule: "ph-glass", how: "told", why: "x" } }, status: "ready" }, { status: "ready" }]) await answer(token, move);
  expect(db().prepare("select status, family from parcel where id = ?").get(box.id)).toEqual({ status: "open", family: "Ana Sample" });
  expect(lines()[2]).toMatchObject({ settled: {} });
  expect((await answer(token, { do: "done" })).status).toBe(200);
  expect(row(token).listed_at).toBeTruthy();
  expect(db().prepare("select user_name from audit where workspace_id = ? and action = 'family.done'").get(p.ws)).toEqual({ user_name: "The family (by link)" });
  db().prepare("update parcel set status = 'ready' where id = ?").run(box.id);
  expect((await answer(token, { do: "add", text: "one more" })).status).toBe(409);
});

test("two quick taps don't undo each other", async () => {
  const { token } = await shared();
  await Promise.all(["soap $2", "books $4", "socks $1"].map((text) => answer(token, { do: "add", text })));
  expect(JSON.parse(row(token).lines)).toHaveLength(4);
});

test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared();
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect([(await answer(token)).status, (await answer(second)).status]).toEqual([404, 200]);
  expect((await ask("stop")).link).toBeNull();
  expect((await answer(second)).status).toBe(404);
  const third = tokenIn((await ask("make")).link.url);
  expect([token, second]).not.toContain(third);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect((await answer(third)).status).toBe(404);
  expect(() => title(third)).toThrow("does not work any more");
});

test("extending keeps the address", async () => {
  const { ask, token } = await shared();
  const { link } = await ask("extend", { days: 400 });
  expect(tokenIn(link.url)).toBe(token);
  expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});

test("a link stops when its record or workspace is deleted", async () => {
  const { p, box, token } = await shared();
  await p.ok("DELETE", `/api/boxes/${box.id}`);
  expect((await answer(token)).status).toBe(404);
  const other = await shared();
  await other.p.ok("POST", "/api/auth/organization/delete", { organizationId: other.p.ws });
  expect((await answer(other.token)).status).toBe(404);
});

test("nobody can make, stop or see a link to another workspace's record", async () => {
  const { box, token } = await shared();
  const b: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "parcel", id: box.id, do: what })).status]).toEqual([what, 404]);
  expect((await answer(token)).status).toBe(200);
});

test("only listed tables can be shared, and a link opens only its own kind", async () => {
  const { p, token } = await shared();
  for (const kind of ["file", "user", "audit"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});

test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared();
  process.env.AUTH_SECRET = "another secret that is long enough to use";
  try {
    expect(title(token)).toBe(1);
    const now = tokenIn((await ask("make")).link.url);
    expect(now).not.toBe(token);
    expect(title(now)).toBe(1);
    expect(() => title(token)).toThrow();
  } finally { delete process.env.AUTH_SECRET; }
});

test("answers are limited by link, guesses by address, and other sites can't answer", async () => {
  const { token } = await shared();
  const evil = new Browser();
  evil.origin = "https://evil.example.com";
  expect((await answer(token, undefined, evil)).status).toBe(403);
  const byLink: number[] = [];
  for (let i = 0; i < 601; i++) byLink.push((await answer(token)).status);
  expect([byLink[0], byLink.at(-1)]).toEqual([200, 429]);
  const one = new Browser();
  const guesses: number[] = [];
  for (let i = 0; i < 121; i++) guesses.push((await answer("A".repeat(22), undefined, one)).status);
  expect([guesses[0], guesses.at(-1)]).toEqual([404, 429]);
});
