import { goodOf } from "../engine/list.ts";
import { countries, placeName } from "../engine/rules.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { closed, linesOf, nameOf, nextNumber, openParcel, type ParcelRow, type Person, personOf, type Status, thing, title } from "./book.ts";
import { forCountry } from "./lines.ts";

type Given = { country: ParcelRow["country"]; lang: ParcelRow["lang"]; kind: ParcelRow["kind"]; service: ParcelRow["service"]; sender: Partial<Person>; receiver: Partial<Person> };
export function addBox(ws: { id: string; data: Scoped }, given: Given, more: Partial<ParcelRow> = {}) {
  const sender = { ...personOf("{}"), ...given.sender }, receiver = { ...personOf("{}"), ...given.receiver };
  return ws.data.insert<ParcelRow>("parcel", { ...given, sender, receiver, family: nameOf(sender), number: nextNumber(ws.id), ...more });
}

/** Any change to a ready box means it has to be read again. */
export const reopen = (r: ParcelRow): Partial<ParcelRow> => (r.status === "ready" ? { status: "open", ready_by: "", ready_at: null } : {});

const order: Record<Status, Status[]> = { open: ["ready"], ready: ["open", "sent"], sent: ["ready", "delivered", "held", "returned"], delivered: ["sent", "held", "returned"], held: ["sent", "delivered", "returned"], returned: ["sent", "held", "delivered"] };

/** Moves a box along: ready, sent, and what happened to it. Says why when it can't. `today` is the workspace's day. */
export function move(data: Scoped, row: ParcelRow, to: Status, x: { on?: string; why?: string; things?: string[]; by: string; today: string; at?: string }): Partial<ParcelRow> {
  const at = x.at ?? new Date().toISOString(), day = x.on ?? x.today;
  if (day > x.today) throw new Oops(400, "That day has not come yet.");
  if (to === row.status && !["held", "returned"].includes(to)) return {};
  if (to !== row.status && !order[row.status].includes(to)) throw new Oops(409, to === "ready" ? "This box is already past that step." : row.status === "open" ? "Mark the box ready first." : "Mark the box as sent first.", "order");
  if (to === "ready" && row.status === "open") {
    const o = openParcel(data, row);
    if (!o.lines.length) throw new Oops(409, "List what is in the box first.", "not_ready");
    if (o.result.stops) throw new Oops(409, `${o.result.stops === 1 ? "One thing" : `${o.result.stops} things`} can't go. Take it out or settle it first.`, "not_ready");
    if (!o.result.ready) throw new Oops(409, `${o.result.open} ${o.result.open === 1 ? "thing still needs" : "things still need"} an answer.`, "not_ready");
    if (o.missing.length) throw new Oops(409, `Add ${o.missing.join(", ")}.`, "not_ready");
    return { status: to, ready_by: x.by, ready_at: at };
  }
  // Only the last word on a box counts, so an earlier one is taken back first.
  for (const t of data.list<{ id: string }>("trouble", { where: { parcel_id: row.id } })) data.remove("trouble", t.id);
  if (to === "open") return { status: to, ready_by: "", ready_at: null };
  if (to === "ready") return { status: to, sent_on: null, outcome_on: null, outcome_note: "" };
  if (to === "sent") return { status: to, sent_on: row.sent_on ?? day, outcome_on: null, outcome_note: "" };
  // Today is always taken: after a move to a zone further west, the day it was sent can still be to come.
  if (row.sent_on && day < row.sent_on && day !== x.today) throw new Oops(400, `Box ${row.number} was sent on ${row.sent_on}. Give a later day.`);
  if (to === "delivered") return { status: to, outcome_on: day, outcome_note: x.why ?? "" };
  if (!x.why) throw new Oops(400, "Write what customs said, so the next box can be warned.");
  for (const l of linesOf(row).filter((l) => x.things?.includes(l.id)))
    data.insert("trouble", { parcel_id: row.id, parcel_number: row.number, country: row.country, good: thing(l), name: goodOf(l.good)?.name.en ?? (l.text || l.said), how: to, why: x.why, created_at: at, happened_on: day });
  return { status: to, outcome_on: day, outcome_note: x.why };
}

/** Everything about a box except its lines and its status. */
export function changeBox(row: ParcelRow, c: Partial<Given> & Partial<Pick<ParcelRow, "box_grams" | "size" | "if_undelivered" | "note">>): Partial<ParcelRow> {
  const { sender, receiver, note, ...rest } = c, out: Record<string, unknown> = { ...rest };
  if (sender) { const s = { ...personOf(row.sender), ...sender }; out.sender = JSON.stringify(s); out.family = nameOf(s); }
  if (receiver) out.receiver = JSON.stringify({ ...personOf(row.receiver), ...receiver });
  if (c.country && c.country !== row.country) out.lines = forCountry(row, c.country);
  const real = Object.fromEntries(Object.entries(out).filter(([k, v]) => v !== row[k as keyof ParcelRow])) as Partial<ParcelRow>;
  if (Object.keys(real).length && closed(row)) throw new Oops(409, `Box ${row.number} was already sent. Copy it to make a new one.`, "sent");
  return { ...real, ...(Object.keys(real).length ? reopen(row) : {}), ...(note !== undefined && note !== row.note ? { note } : {}) };
}
export const where = (r: ParcelRow) => `${title(r)} to ${placeName(countries[r.country])}`;
