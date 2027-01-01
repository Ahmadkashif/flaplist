import { afterEach, expect, test, vi } from "vitest";
import { lineViews } from "@/product/look";
import { openParcel, type ParcelRow } from "@/product/book";
import { paperOf } from "@/product/papers";
import { db } from "@/server/db";
import { usage } from "@/server/plans";
import { scoped } from "@/server/scoped";
import { type Row, whole } from "./box";
import { type Person, signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
const clock = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const zone = (p: Person, name: string) => p.ok("PUT", "/api/workspace/zone", { zone: name });
const next = (day: string, n = 1) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const open = (p: Person, id: string) => { const data = scoped(p.ws); return openParcel(data, data.get<ParcelRow>("parcel", id)); };

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15"]])("%s: a box is sent today, and comes back today or before", async (name, now, day) => {
  clock(now); const p = await signUp(); await zone(p, name);
  const { box } = await whole(p), put = (id: string, body: object) => p.call("PATCH", `/api/boxes/${id}`, body), row = (id: string) => db().prepare("select sent_on, outcome_on from parcel where id = ?").get(id);
  await put(box.id, { status: "ready" }); expect(paperOf(open(p, box.id), "Store", day, false).readyOn).toBe(day);
  await put(box.id, { status: "sent" }); expect(row(box.id)).toEqual({ sent_on: day, outcome_on: null });
  const back = (on?: string) => put(box.id, { status: "held", why: "No permit", things: [JSON.parse(box.lines)[0].id], ...(on && { on }) });
  const no = await back(next(day)); expect([no.status, (await no.json()).error]).toEqual([400, "That day has not come yet."]);
  expect((await back(next(day, -1))).status, "before it was sent").toBe(400);
  expect((await back(day)).status).toBe(200); expect(row(box.id)).toEqual({ sent_on: day, outcome_on: day });

  // The next box is warned with that day, also after a new zone.
  const { box: later }: { box: Row } = await whole(p), warned = () => lineViews(open(p, later.id))[0].trouble.map((t) => t.on);
  expect(warned()).toEqual([day]); await zone(p, name === "Asia/Tokyo" ? "America/New_York" : "Asia/Tokyo"); expect(warned()).toEqual([day]); expect(row(box.id)).toEqual({ sent_on: day, outcome_on: day });
});

test("the warning carries the day the store gave, not the day it was written down", async () => {
  const p = await signUp(), { box } = await whole(p); db().prepare("update parcel set status = 'sent', sent_on = '2026-11-02' where id = ?").run(box.id);
  await p.ok("PATCH", `/api/boxes/${box.id}`, { status: "returned", on: "2026-11-20", why: "No permit", things: [JSON.parse(box.lines)[0].id] });
  expect(lineViews(open(p, (await whole(p)).box.id))[0].trouble.map((t) => t.on)).toEqual(["2026-11-20"]);
});

test("the boxes of a month start again at midnight there, not in UTC", async () => {
  clock("2027-02-01T02:00:00Z"); const p = await signUp(), boxes = () => usage(p.ws).find((u) => u.name === "boxes")!.used;
  const one = (await whole(p)).box.id, two = (await whole(p)).box.id, made = (id: string, at: string) => db().prepare("update parcel set created_at = ? where id = ?").run(at, id);
  made(one, "2027-01-20T12:00:00.000Z"); made(two, "2027-01-01T03:00:00.000Z");
  expect(boxes(), "the evening of January 31 in New York").toBe(1); await zone(p, "Asia/Tokyo"); expect(boxes(), "February 1 in Tokyo").toBe(0);
});

test("a link says its last day in the workspace's zone", async () => {
  clock("2027-01-15T01:00:00Z"); const p = await signUp(), { box } = await whole(p), link = async () => (await p.ok("POST", "/api/shares", { kind: "parcel", id: box.id, do: "make", days: 10 })).link;
  expect((await link()).until).toBe("2027-01-24"); await zone(p, "Asia/Tokyo"); expect((await link()).until).toBe("2027-01-25");
});
