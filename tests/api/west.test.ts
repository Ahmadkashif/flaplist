import { afterEach, expect, test, vi } from "vitest";
import { whole } from "./box";
import { type Person, signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
// It is already January 15 in Tokyo, and still January 14 in Chicago. A workspace that moves there keeps the days it saved.
const SAVED = "2027-01-15", TODAY = "2027-01-14", BEFORE = "2027-01-13";
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const move = (p: Person, zone: string) => p.ok("PUT", "/api/workspace/zone", { zone });
const answer = async (r: Response) => [r.status, r.ok ? "" : (await r.json()).error];


test.each(["delivered", "held", "returned"])("after a move west, a box that was sent can be %s today", async (status) => {
  at("2027-01-14T20:00:00Z");
  const p = await signUp(); await move(p, "Asia/Tokyo");
  const { box } = await whole(p); for (const s of ["ready", "sent"]) await p.ok("PATCH", `/api/boxes/${box.id}`, { status: s });
  const put = (on: string) => p.call("PATCH", `/api/boxes/${box.id}`, { status, on, why: "Customs asked" });
  await move(p, "America/Chicago");
  expect([await answer(await put(BEFORE)), await answer(await put(SAVED))]).toEqual([[400, `Box ${box.number} was sent on ${SAVED}. Give a later day.`], [400, "That day has not come yet."]]);
  expect((await (await put(TODAY)).json()).box).toMatchObject({ status, sent_on: SAVED, outcome_on: TODAY });
});
