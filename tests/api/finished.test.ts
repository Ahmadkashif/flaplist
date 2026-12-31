import { expect, test } from "vitest";
import { askOwner } from "@/product/finished";
import { db } from "@/server/db";
import { state, whole } from "./box";
import { join, type Person, signUp } from "./helpers";

const go = (p: Person, id: string, status: string) => p.ok("PATCH", `/api/boxes/${id}`, { status });
async function made(p: Person) {
  const { box } = await whole(p), { paper } = await p.ok("POST", `/api/boxes/${box.id}/papers`, { kind: "family" });
  return { ...box, all: [`/api/papers/${paper.id}`, `/api/boxes/${box.id}`] };
}
const lines = (p: Person, action: string) => db().prepare("select user_name, subject from audit where workspace_id = ? and action = ?").all(p.ws, action) as { user_name: string; subject: string }[];

test("a member can delete a box that was never sent, and its papers", async () => {
  const o = await signUp(), m = await join(o), box = await made(o);
  await go(m, box.id, "ready");
  for (const url of box.all) await m.ok("DELETE", url);
  expect(lines(o, "box.deleted")).toHaveLength(1);
});

test("only an owner can delete a sent box or its papers, also after it is opened again", async () => {
  const o = await signUp(), m = await join(o), box = await made(o);
  const refused = async () => { for (const url of box.all) { const res = await m.call("DELETE", url); expect(res.status).toBe(403); expect((await res.json()).error).toMatch(/Only an owner can [a-z ]+\. Ask person\d+\.$/); } };
  await go(m, box.id, "ready"); await go(m, box.id, "sent");
  await refused();
  await go(m, box.id, "delivered");
  await refused();
  await go(m, box.id, "sent"); await go(m, box.id, "ready");
  expect(lines(o, "box.unsent")[0].user_name).toBe(m.email.split("@")[0]);
  await go(m, box.id, "open");
  await refused();
  expect((await state(o, box.id)).status).toBe("open");
  for (const url of box.all) await o.ok("DELETE", url);
  for (const what of ["paper.deleted", "box.deleted"]) expect(lines(o, what)[0].subject).toContain(`Box ${box.number}`);
});

test("the refusal names every owner", async () => {
  const o = await signUp(), two = await join(o, "owner"); await join(o);
  expect(askOwner({ id: o.ws })).toBe(`Only an owner can delete it. Ask ${o.email.split("@")[0]} or ${two.email.split("@")[0]}.`);
});
