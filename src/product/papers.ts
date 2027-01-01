import { counterSheet, familyList, invoice, type PaperOf } from "../engine/papers.ts";
import { Oops } from "../server/errors.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { dayOf } from "../server/zone.ts";
import type { OpenParcel, PaperRow } from "./book.ts";

export const paperName: Record<PaperRow["kind"], string> = { counter: "Counter sheet", family: "List to sign", invoice: "Courier invoice" };
export const boxOf = (o: OpenParcel) => ({ country: o.row.country, service: o.row.service, kind: o.row.kind, contact: o.receiver.phone || o.receiver.email, boxGrams: o.row.box_grams, lines: o.lines });

export function paperOf(o: OpenParcel, store: string, madeOn: string, sample: boolean): PaperOf {
  const day = (at: string) => dayOf({ id: o.row.workspace_id }, at);
  return { number: o.row.number, store, box: boxOf(o), result: { ...o.result, lines: o.result.lines.map((l) => ({ ...l, flags: l.flags.map((x) => (x.settled ? { ...x, settled: { ...x.settled, at: day(x.settled.at) } } : x)) })) }, sender: o.sender, receiver: o.receiver, lang: o.row.lang, size: o.row.size, ifUndelivered: o.row.if_undelivered, readyBy: o.row.ready_by, readyOn: o.row.ready_at ? day(o.row.ready_at) : madeOn, madeOn, sample };
}
/** Makes the PDF, keeps it with the store's files, and lists it. A sheet stays as it was on the day it was made. */
export async function makePaper(ws: { id: string; name: string; userId: string | null; data: Scoped; sample: boolean }, o: OpenParcel, kind: PaperRow["kind"], by: string, at = new Date()): Promise<PaperRow> {
  if (!o.lines.length) throw new Oops(400, "List what is in the box first.");
  // The signed list can be read back before the box is ready. The other two leave the store, so they wait.
  if (kind !== "family" && o.row.status === "open") throw new Oops(409, "Finish the list and mark the box ready first.", "not_ready");
  const bytes = await { counter: counterSheet, family: familyList, invoice }[kind](paperOf(o, ws.name, dayOf(ws, at), ws.sample));
  const file = await saveFile(ws.id, ws.userId, { name: `box-${o.row.number}-${kind}.pdf`, bytes });
  return ws.data.insert<PaperRow>("paper", { parcel_id: o.row.id, file_id: file.id, number: o.row.number, kind, by_name: by, created_at: at.toISOString() });
}
