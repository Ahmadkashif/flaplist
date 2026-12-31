import type { ParcelRow } from "@/product/book";
import { reopen, where } from "@/product/boxes";
import { LineChange } from "@/product/input";
import { canEdit, changeLine, removeLine } from "@/product/lines";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const given = await body(LineChange), row = ws.data.get<ParcelRow>("parcel", params.id, "That box");
  canEdit(row);
  const { before, after, ...change } = changeLine(row, params.line, given, ws.user.name);
  ws.data.update("parcel", row.id, { ...change, ...reopen(row) });
  const short = (l: typeof before) => Object.fromEntries(Object.keys(l).filter((k) => k !== "id" && JSON.stringify(before[k as keyof typeof l]) !== JSON.stringify(after[k as keyof typeof l])).map((k) => [k, l[k as keyof typeof l]]));
  ws.record(given.settle ? "line.settled" : "line.changed", `${after.said}, ${where(row)}`, short(before), short(after));
  return { line: after };
});
export const DELETE = api(({ ws, params }) => {
  const row = ws.data.get<ParcelRow>("parcel", params.id, "That box");
  canEdit(row);
  const { gone, ...change } = removeLine(row, params.line);
  ws.data.update("parcel", row.id, { ...change, ...reopen(row) });
  ws.record("line.removed", `${gone.said}, ${where(row)}`);
});
