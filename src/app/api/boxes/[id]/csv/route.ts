import { boxCsv } from "@/engine/papers";
import { openParcel, type ParcelRow } from "@/product/book";
import { boxOf } from "@/product/papers";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(({ ws, params }) => {
  const o = openParcel(ws.data, ws.data.get<ParcelRow>("parcel", params.id, "That box"));
  if (o.row.status === "open") throw new Oops(409, "Finish the list and mark the box ready first.", "not_ready");
  return download(boxCsv(boxOf(o), o.result), `box-${o.row.number}.csv`, "text/csv; charset=utf-8");
});
