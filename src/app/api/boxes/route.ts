import { type ParcelRow, nameOf, openParcel } from "@/product/book";
import { addBox, where } from "@/product/boxes";
import { NewBox } from "@/product/input";
import { addText } from "@/product/lines";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const POST = api(async ({ ws, body }) => {
  const { text, ...given } = await body(NewBox);
  assertRoom(ws.id, "boxes");
  const first = text ? addText({ lines: "[]", removed: "[]" }, text) : null;
  const box = addBox(ws, given, first ? { lines: first.lines } : {});
  ws.record("box.added", where(box));
  return { box };
});
/** Every box with where it stands. */
export const GET = api(({ ws }) => ({ boxes: ws.data.list<ParcelRow>("parcel", { order: "number", desc: true }).map((r) => { const o = openParcel(ws.data, r); return { id: r.id, number: r.number, country: r.country, status: r.status, family: nameOf(o.sender), lines: o.result.lines, box: o.result.box, stops: o.result.stops, open: o.result.open, cents: o.result.cents, grams: o.result.grams }; }) }));
