import { z } from "zod";
import { openParcel, type ParcelRow } from "@/product/book";
import { where } from "@/product/boxes";
import { makePaper, paperName } from "@/product/papers";
import { api } from "@/server/api";

const Which = z.object({ kind: z.enum(["counter", "family", "invoice"]) });
export const POST = api(async ({ ws, params, body }) => {
  const { kind } = await body(Which), o = openParcel(ws.data, ws.data.get<ParcelRow>("parcel", params.id, "That box"));
  const paper = await makePaper(ws, o, kind, ws.user.name);
  ws.record("paper.made", `${paperName[kind]}, ${where(o.row)}`);
  return { paper, url: `/api/files/${paper.file_id}` };
});
