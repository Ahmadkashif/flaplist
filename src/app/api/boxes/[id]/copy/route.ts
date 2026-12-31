import { type ParcelRow, personOf } from "@/product/book";
import { addBox, where } from "@/product/boxes";
import { copyLines } from "@/product/lines";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

/** The same family sends again: same people, same things. A person looks at each decision once more. */
export const POST = api(({ ws, params }) => {
  const r = ws.data.get<ParcelRow>("parcel", params.id, "That box");
  assertRoom(ws.id, "boxes");
  const box = addBox(ws, { country: r.country, lang: r.lang, kind: r.kind, service: r.service, sender: personOf(r.sender), receiver: personOf(r.receiver) }, { lines: copyLines(r), size: r.size, if_undelivered: r.if_undelivered, copied_from: r.number });
  ws.record("box.copied", where(box), null, `Box ${r.number}`);
  return { box };
});
