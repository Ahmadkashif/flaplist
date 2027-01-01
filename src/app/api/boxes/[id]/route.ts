import type { PaperRow, ParcelRow } from "@/product/book";
import { changeBox, move, where } from "@/product/boxes";
import { assertCanDelete } from "@/product/finished";
import { BoxChange } from "@/product/input";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { deleteFile } from "@/server/files";
import { stopShare } from "@/server/share";
import { today } from "@/server/zone";

export const PATCH = api(async ({ ws, params, body }) => {
  const before = ws.data.get<ParcelRow>("parcel", params.id, "That box"), { status, on, why, things, ...rest } = await body(BoxChange);
  // All or nothing: a step that is refused leaves the box, its warnings and its history as they were.
  return db().transaction(() => {
    let box = before;
    const change = changeBox(before, rest);
    if (Object.keys(change).length) {
      box = ws.data.update<ParcelRow>("parcel", box.id, change);
      const keys = (Object.keys(change) as (keyof ParcelRow)[]).filter((k) => !["lines", "ready_by", "ready_at"].includes(k)), part = (r: ParcelRow) => Object.fromEntries(keys.map((k) => [k, r[k]]));
      ws.record("box.changed", where(box), part(before), part(box));
    }
    if (status) {
      const was = box, step = move(ws.data, box, status, { on, why, things, by: ws.user.name, today: today(ws) });
      if (Object.keys(step).length) {
        box = ws.data.update<ParcelRow>("parcel", box.id, step);
        ws.record(status === "ready" && was.status === "sent" ? "box.unsent" : `box.${status}`, where(box), { status: was.status, outcome_note: was.outcome_note }, { status: box.status, outcome_note: box.outcome_note });
      }
    }
    return { box };
  })();
});
export const DELETE = api(({ ws, params }) => {
  const box = ws.data.get<ParcelRow>("parcel", params.id, "That box"), papers = ws.data.list<PaperRow>("paper", { where: { parcel_id: box.id } });
  assertCanDelete(ws, box, `Box ${box.number} was sent.`);
  stopShare(ws, "parcel", box.id);
  ws.data.remove("parcel", box.id);
  for (const p of papers) if (ws.data.find("file", p.file_id)) deleteFile(ws.id, p.file_id);
  ws.record("box.deleted", where(box));
});
