import { expect, test } from "vitest";
import { db } from "@/server/db";
import { whole } from "./box";
import { signUp } from "./helpers";

// A step that is refused changes nothing: not the warning for the next box, not the box, not the history.
const WHY = "Customs asked for the charger's papers";
async function held() {
  const p = await signUp(), { box } = await whole(p), patch = (v: object) => p.call("PATCH", `/api/boxes/${box.id}`, v);
  for (const status of ["ready", "sent"]) await p.ok("PATCH", `/api/boxes/${box.id}`, { status });
  await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "held", why: WHY, things: JSON.parse(box.lines).map((l: { id: string }) => l.id) });
  const all = () => ["parcel", "trouble", "audit"].map((t) => db().prepare(`select * from ${t} where workspace_id = ? order by id`).all(p.ws));
  return { p, box, patch, all };
}

test.each([
  ["a day before it was sent", { status: "returned", why: "Sent back", on: "2020-01-01" }, 400],
  ["no reason", { status: "returned" }, 400],
  ["a day to come", { status: "delivered", on: "2099-01-01" }, 400],
])("a held box keeps its warning when a step is refused for %s", async (_, step, code) => {
  const { patch, all } = await held(), before = all();
  expect(before[1].length).toBeGreaterThan(0);
  expect((await patch({ ...step, note: "Call the sender" })).status).toBe(code);
  expect(all()).toEqual(before);
});

test("a change that comes with a refused step is not saved, and both are saved when the step is fine", async () => {
  const p = await signUp(), { box } = await whole(p), row = () => db().prepare("select status, note from parcel where id = ?").get(box.id);
  const before = row();
  expect((await p.call("PATCH", `/api/boxes/${box.id}`, { note: "Call first", status: "sent" })).status).toBe(409);
  expect(row()).toEqual(before);
  await p.ok("PATCH", `/api/boxes/${box.id}`, { note: "Call first", status: "ready" });
  expect(row()).toEqual({ status: "ready", note: "Call first" });
});
