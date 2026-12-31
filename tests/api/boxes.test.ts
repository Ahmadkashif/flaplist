import { expect, test } from "vitest";
import { db } from "@/server/db";
import { from, newBox, state, to, whole } from "./box";
import { type Person, signUp } from "./helpers";

const why = async (r: Promise<Response>) => { const x = await r; return [x.status, (await x.json()).error as string] as const; };
const linesOf = (id: string) => JSON.parse((db().prepare("select lines from parcel where id = ?").get(id) as { lines: string }).lines);
const put = (p: Person, id: string, body: unknown) => p.call("PATCH", `/api/boxes/${id}`, body);

test("a typed list becomes a ready box, printed and sent", async () => {
  const p = await signUp(), { box } = await whole(p);
  expect(await state(p, box.id)).toMatchObject({ number: 1, stops: 0, open: 0, cents: 2200, family: "Ana Sample" });
  expect((await p.post(`/api/boxes/${box.id}/papers`, { kind: "counter" })).status).toBe(409);
  const { box: done } = await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "ready" });
  expect(done).toMatchObject({ status: "ready", ready_by: p.email.split("@")[0] });
  for (const kind of ["counter", "family", "invoice"]) {
    const { url } = await p.ok("POST", `/api/boxes/${box.id}/papers`, { kind }), res = await p.get(url);
    expect([res.status, Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()]).toEqual([200, "%PDF-"]);
  }
  const csv = await (await p.get(`/api/boxes/${box.id}/csv`)).text();
  expect(csv).toContain("610910,2,6,8.00,India");
  await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "sent" });
  expect((await why(p.post(`/api/boxes/${box.id}/lines`, { text: "soap" })))[0]).toBe(409);
  expect((await why(put(p, box.id, { country: "MX" })))[0]).toBe(409);
});

test("a box isn't ready while anything is open, and says what", async () => {
  const p = await signUp(), { box } = await p.ok("POST", "/api/boxes", newBox({ text: "clothes\n1 perfume $20" }));
  expect(await why(put(p, box.id, { status: "ready" }))).toEqual([409, "One thing can't go. Take it out or settle it first."]);
  const perfume = linesOf(box.id)[1].id;
  await p.ok("DELETE", `/api/boxes/${box.id}/lines/${perfume}`);
  expect((await why(put(p, box.id, { status: "ready" })))[1]).toMatch(/still need/);
  const { box: bare } = await whole(p, { sender: {}, receiver: { phone: "1" } });
  expect((await why(put(p, bare.id, { status: "ready" })))[1]).toBe("Add the sender's name, the sender's address, the receiver's name, the receiver's address.");
  const { box: empty } = await p.ok("POST", "/api/boxes", newBox());
  expect((await why(put(p, empty.id, { status: "ready" })))[1]).toBe("List what is in the box first.");
  expect((await why(put(p, empty.id, { status: "sent" })))[1]).toBe("Mark the box ready first.");
});

test("any change to a ready box opens it again, but a note doesn't", async () => {
  const p = await signUp(), { box, lines } = await whole(p), ready = () => p.ok("PATCH", `/api/boxes/${box.id}`, { status: "ready" });
  await ready();
  await p.ok("PATCH", `/api/boxes/${box.id}`, { note: "call first" });
  expect((await state(p, box.id)).status).toBe("ready");
  await p.ok("PATCH", `/api/boxes/${box.id}/lines/${lines[0].id}`, { quantity: 3 });
  expect((await state(p, box.id)).status).toBe("open");
  await ready();
  await p.ok("PATCH", `/api/boxes/${box.id}`, { size: "10 x 10 x 10" });
  expect((await state(p, box.id)).status).toBe("open");
});

test("a line can be corrected, taken out and put back", async () => {
  const p = await signUp(), { box, lines } = await whole(p), at = `/api/boxes/${box.id}/lines`;
  const { line } = await p.ok("PATCH", `${at}/${lines[0].id}`, { text: "Men's cotton work aprons", code: "6211.32" });
  expect(line).toMatchObject({ text: "Men's cotton work aprons", code: "621132" });
  expect((await why(p.call("PATCH", `${at}/${lines[0].id}`, { code: "12" })))[1]).toContain("A tariff code has six digits");
  expect((await why(p.call("PATCH", `${at}/${lines[0].id}`, { quantity: 0 })))[1]).toContain("At least one");
  expect((await why(p.call("PATCH", `${at}/${lines[0].id}`, { answers: { who: "robots" } })))[1]).toContain("Pick one of the answers");
  await p.ok("DELETE", `${at}/${lines[0].id}`);
  expect(linesOf(box.id)).toHaveLength(1);
  await p.ok("POST", at, { restore: lines[0].id });
  expect(linesOf(box.id).map((l: { text: string }) => l.text)).toEqual(["", "Men's cotton work aprons"]);
  expect((await p.call("DELETE", `${at}/nothing`)).status).toBe(404);
});

test("a decision needs a reason and a name, and goes when the thing changes", async () => {
  const p = await signUp(), { box } = await p.ok("POST", "/api/boxes", newBox({ text: "3 ceramic mugs $4" })), at = `/api/boxes/${box.id}/lines/${JSON.parse(box.lines)[0].id}`;
  expect((await p.call("PATCH", at, { settle: { rule: "ph-fragile", how: "told", why: "" } })).status).toBe(400);
  expect((await p.call("PATCH", at, { settle: { rule: "made-up", how: "told", why: "because" } })).status).toBe(400);
  const { line } = await p.ok("PATCH", at, { settle: { rule: "ph-fragile", how: "told", why: "Sender takes the risk" } });
  expect(line.settled["ph-fragile"]).toMatchObject({ how: "told", by: p.email.split("@")[0] });
  // Another count keeps it. Another thing doesn't.
  expect((await p.ok("PATCH", at, { quantity: 4 })).line.settled).toHaveProperty("ph-fragile");
  expect((await p.ok("PATCH", at, { answers: { cup: "glass" } })).line.settled).toEqual({});
});

test("changing the country drops the old country's decisions", async () => {
  const p = await signUp(), { box } = await p.ok("POST", "/api/boxes", newBox({ text: "3 ceramic mugs $4" })), id = JSON.parse(box.lines)[0].id;
  await p.ok("PATCH", `/api/boxes/${box.id}/lines/${id}`, { settle: { rule: "ph-fragile", how: "told", why: "Sender takes the risk" } });
  await p.ok("PATCH", `/api/boxes/${box.id}`, { country: "JM" });
  expect(linesOf(box.id)[0].settled).toEqual({});
  expect((await why(put(p, box.id, { country: "FR" })))[1]).toMatch(/We only know the rules for/);
});

test("what customs held warns on the next box with the same thing", async () => {
  const p = await signUp(), { box, lines } = await whole(p);
  for (const status of ["ready", "sent"]) await p.ok("PATCH", `/api/boxes/${box.id}`, { status, on: "2026-12-01" });
  expect(await why(put(p, box.id, { status: "returned", on: "2026-12-20" }))).toEqual([400, "Write what customs said, so the next box can be warned."]);
  expect((await why(put(p, box.id, { status: "delivered", on: "2026-11-01" })))[0]).toBe(400);
  await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "returned", on: "2026-12-20", why: "Used clothes refused", things: [lines[0].id] });
  const rows = () => db().prepare("select good, how, why, country from trouble where workspace_id = ?").all(p.ws);
  expect(rows()).toEqual([{ good: "t-shirt", how: "returned", why: "Used clothes refused", country: "PH" }]);
  const { openParcel } = await import("@/product/book"), { scoped } = await import("@/server/scoped"), data = scoped(p.ws);
  const next = await p.ok("POST", `/api/boxes/${box.id}/copy`);
  expect(next.box).toMatchObject({ number: 2, copied_from: 1, status: "open", country: "PH" });
  const seen = Object.values(openParcel(data, data.get("parcel", next.box.id)).trouble);
  expect(seen.map((t) => t.length)).toEqual([1, 0]);
  // Said wrong, then corrected: only the last word counts.
  await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "delivered", on: "2026-12-22" });
  expect(rows()).toEqual([]);
});

test("a copy asks for each decision again", async () => {
  const p = await signUp(), { box } = await p.ok("POST", "/api/boxes", newBox({ text: "3 ceramic mugs $4", sender: from, receiver: to })), id = JSON.parse(box.lines)[0].id;
  await p.ok("PATCH", `/api/boxes/${box.id}/lines/${id}`, { settle: { rule: "ph-fragile", how: "told", why: "Sender takes the risk" } });
  const { box: next } = await p.ok("POST", `/api/boxes/${box.id}/copy`), [line] = JSON.parse(next.lines);
  expect(line).toMatchObject({ said: "3 ceramic mugs $4", settled: {} });
  expect(line.id).not.toBe(id);
});

test("deleting a box takes its papers and warnings with it", async () => {
  const p = await signUp(), { box } = await whole(p), { url } = await p.ok("POST", `/api/boxes/${box.id}/papers`, { kind: "family" });
  await p.ok("DELETE", `/api/boxes/${box.id}`);
  expect((await p.get(url)).status).toBe(404);
  expect(db().prepare("select count(*) n from paper where workspace_id = ?").get(p.ws)).toEqual({ n: 0 });
});

test("search finds our goods in three languages and has no codes until the lists are fetched", async () => {
  const p = await signUp();
  for (const q of ["towel", "toalla", "tuwalya"]) expect((await p.ok("GET", `/api/search?q=${q}`)).goods.map((g: { id: string }) => g.id)).toContain("towel");
  expect((await p.ok("GET", "/api/search?q=towel")).codes).toBeNull();
});
