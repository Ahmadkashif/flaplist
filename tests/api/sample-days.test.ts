import { afterEach, expect, test, vi } from "vitest";
import { linesOf, openParcel, type ParcelRow, personOf } from "@/product/book";
import { countries } from "@/engine/rules";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf } from "@/server/zone";
import { Browser } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
const rows = () => db().prepare("select * from parcel where workspace_id = (select workspace_id from parcel order by rowid desc limit 1) order by number").all() as ParcelRow[];
async function sample(now: string, zone = "America/New_York") {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const s = new Browser(); await s.ok("POST", "/api/sample"); const id = rows()[0].workspace_id;
  return { id, zone };
}
// The federal holidays around the days we open it on.
const closed = ["2026-10-12", "2026-11-11", "2026-11-26", "2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15"];

test.each(["2027-01-05T15:00:00Z", "2027-01-20T15:00:00Z", "2027-03-01T15:00:00Z", "2027-01-04T01:00:00Z", "2026-12-28T15:00:00Z"])("opened at %s, the sample's work was done in shop hours on days the post is open", async (now) => {
  const { id, zone } = await sample(now);
  const hour = (at: string) => Number(new Date(at).toLocaleString("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }));
  const boxes = rows(), old = boxes.filter((b) => b.status !== "open").map((b) => b.number);
  const events = (db().prepare("select action, subject, at from audit where workspace_id = ? order by at").all(id) as { action: string; subject: string; at: string }[]).filter((e) => old.some((n) => new RegExp(`\\bbox ${n}\\b`, "i").test(e.subject)));
  expect(events.length).toBeGreaterThan(15);
  for (const e of events) {
    const day = dayOf({ id }, e.at), week = new Date(`${day}T12:00:00Z`).getUTCDay();
    expect([e.subject, day, week === 0 || week === 6 || closed.includes(day)]).toEqual([e.subject, day, false]);
    expect(hour(e.at), e.action).toBeGreaterThanOrEqual(9); expect(hour(e.at), e.action).toBeLessThan(18);
    expect(e.at <= new Date().toISOString()).toBe(true);
  }
  // Boxes are numbered in the order they came in, and each is added, made ready and sent in that order.
  const added = old.map((n) => events.find((e) => e.action === "box.added" && new RegExp(`\\bbox ${n}\\b`, "i").test(e.subject))!.at);
  expect(added).toEqual([...added].sort());
  for (const n of old) {
    const steps = events.filter((e) => new RegExp(`\\bbox ${n}\\b`, "i").test(e.subject)).map((e) => e.action).filter((x) => x.startsWith("box."));
    expect(steps).toEqual(["box.added", "box.ready", "box.sent", "box.delivered", "box.held", "box.returned"].filter((x) => steps.includes(x)));
  }
  // Across the sea and back again takes weeks.
  const back = boxes.find((b) => b.status === "returned")!;
  expect((Date.parse(back.outcome_on!) - Date.parse(back.sent_on!)) / 86400_000).toBeGreaterThanOrEqual(21);
});

test("a packed box weighs a little more than what is in it", async () => {
  const { id } = await sample("2027-01-05T15:00:00Z"), data = scoped(id);
  for (const b of rows().filter((b) => b.box_grams)) {
    const inside = linesOf(b).reduce((n, l) => n + l.quantity * l.grams!, 0), carton = b.box_grams! - inside;
    expect([b.number, carton >= 400 && carton <= 1000, carton]).toEqual([b.number, true, carton]);
    expect(openParcel(data, b).result.grams).toBe(b.box_grams);
  }
});

test("the sample's families live near one store, and no phone number can be a real one", async () => {
  await sample("2027-01-05T15:00:00Z");
  for (const b of rows()) {
    const from = personOf(b.sender), to = personOf(b.receiver);
    expect(from.phone).toMatch(/^(212|332|347|646|718|917|929)-555-01\d\d$/);
    if (from.state) expect(from.state).toBe("NY");
    if (to.phone) expect(to.phone).toMatch(/0000 0\d{3}$|^\+1 876 555 01\d\d$|000 0\d{3}$/);
    expect(`${from.last} ${to.last}`).toMatch(/^Sample-\S+ Sample-\S+$/);
    expect(b.note).not.toMatch(/\bat \d/);
  }
});

test("the notes on the Philippines say what the postal page says", () => {
  const ph = countries.PH, coffee = ph.rules.filter((r) => /coffee/.test(r.id));
  expect(coffee).toHaveLength(2);
  // Words of ours that name the FDA stand beside official words that name it too.
  for (const r of coffee) { expect(r.say.en).toContain("Philippine FDA"); expect(r.quote).toContain("Approval from the Food and Drug Administration (FDA) – Philippines is required for items that exceed these limits."); }
  const [note] = ph.notes;
  expect(note.say.en).toContain("commercial invoice"); expect(note.say.en).toContain("3,000 pesos"); expect(note.say.en).toContain("$30");
  expect(Object.values(note.say).join(" ")).not.toMatch(/not given|no un regalo|hindi regalo/);
});
