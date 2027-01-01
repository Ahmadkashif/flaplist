import { check, type Line, type Settled } from "../engine/check.ts";
import { goodOf } from "../engine/list.ts";
import { countries, type CountryId } from "../engine/rules.ts";
import type { Lang } from "../engine/types.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";

export type Person = { last: string; first: string; business: string; phone: string; email: string; address1: string; address2: string; city: string; state: string; postal: string };
export const nobody: Person = { last: "", first: "", business: "", phone: "", email: "", address1: "", address2: "", city: "", state: "", postal: "" };
export type Status = "open" | "ready" | "sent" | "delivered" | "held" | "returned";
export type ParcelRow = {
  id: string; workspace_id: string; created_at: string; updated_at: string; number: number; country: CountryId; service: "priority" | "packet"; kind: "gift" | "sale"; lang: Lang; sender: string; receiver: string; family: string;
  lines: string; removed: string; box_grams: number | null; size: string; if_undelivered: "return" | "abandon"; note: string; listed_at: string | null;
  status: Status; ready_by: string; ready_at: string | null; sent_on: string | null; outcome_on: string | null; outcome_note: string; copied_from: number | null; finished_at: string | null;
};
export type TroubleRow = { id: string; created_at: string; parcel_id: string; parcel_number: number; country: CountryId; good: string; name: string; how: "held" | "returned"; why: string; /** The day it happened. */ happened_on: string };
export type PaperRow = { id: string; created_at: string; parcel_id: string; file_id: string; number: number; kind: "counter" | "family" | "invoice"; by_name: string };

export const statusName: Record<Status, string> = { open: "Being listed", ready: "Ready to go", sent: "Sent", delivered: "Delivered", held: "Held by customs", returned: "Sent back" };
export const personOf = (json: string): Person => ({ ...nobody, ...JSON.parse(json) });
export const nameOf = (p: Person) => [p.first, p.last].filter(Boolean).join(" ") || p.business;
export const linesOf = (r: Pick<ParcelRow, "lines">) => JSON.parse(r.lines) as Line[];
export const title = (r: Pick<ParcelRow, "number">) => `Box ${r.number}`;
export const closed = (r: Pick<ParcelRow, "status">) => r.status !== "open" && r.status !== "ready";
/** What a thing is called in the record of trouble: one of our goods, or the words that were used. */
export const thing = (l: Line) => l.good ?? (l.text.trim() || l.said).toLowerCase();

/** One box, checked. Nothing here is stored: it is worked out again each time, so a changed rule shows at once. */
export function openParcel(data: Scoped, row: ParcelRow) {
  const lines = linesOf(row), receiver = personOf(row.receiver), sender = personOf(row.sender);
  const result = check({ country: row.country, service: row.service, kind: row.kind, contact: receiver.phone || receiver.email, boxGrams: row.box_grams, lines });
  const past = data.list<TroubleRow>("trouble", { where: { country: row.country }, desc: true });
  const trouble = Object.fromEntries(lines.map((l) => [l.id, past.filter((t) => t.parcel_id !== row.id && t.good === thing(l))]));
  const missing = [!sender.last && "the sender's name", !sender.address1 && "the sender's address", !receiver.last && "the receiver's name", !receiver.address1 && "the receiver's address"].filter((x): x is string => !!x);
  return { row, lines, sender, receiver, result, trouble, missing, country: countries[row.country] };
}
export type OpenParcel = ReturnType<typeof openParcel>;
export const goodName = (l: Line, lang: Lang) => goodOf(l.good)?.name[lang] ?? l.said;
export const nextNumber = (workspaceId: string) => (db().prepare("select coalesce(max(number), 0) + 1 n from parcel where workspace_id = ?").get(workspaceId) as { n: number }).n;
export type { Line, Settled };
