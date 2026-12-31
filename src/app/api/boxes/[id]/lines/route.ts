import { z } from "zod";
import type { ParcelRow } from "@/product/book";
import { reopen, where } from "@/product/boxes";
import { lineFields } from "@/product/input";
import { addText, canEdit, fillOrigin, restoreLine } from "@/product/lines";
import { api } from "@/server/api";

const Move = z.union([
  z.object({ text: z.string().trim().min(2, "Write what is in the box").max(10_000) }).strict(),
  z.object({ restore: z.string().max(40) }).strict(),
  z.object({ origin: lineFields.origin.min(2, "Name the country") }).strict(),
]);
/** Adds things from a typed list, puts back a line that was taken out, or fills in where the rest was made. */
export const POST = api(async ({ ws, params, body }) => {
  const given = await body(Move), row = ws.data.get<ParcelRow>("parcel", params.id, "That box");
  canEdit(row);
  if ("text" in given) {
    const { added, ...change } = addText(row, given.text);
    ws.data.update("parcel", row.id, { ...change, ...reopen(row) });
    ws.record("line.added", where(row), null, given.text.slice(0, 500));
    return { added };
  }
  if ("restore" in given) {
    const { back, ...change } = restoreLine(row, given.restore);
    ws.data.update("parcel", row.id, { ...change, ...reopen(row) });
    ws.record("line.restored", where(row), null, back.said);
    return { added: [back.id] };
  }
  ws.data.update("parcel", row.id, { ...fillOrigin(row, given.origin), ...reopen(row) });
  ws.record("line.origin", where(row), null, given.origin);
});
