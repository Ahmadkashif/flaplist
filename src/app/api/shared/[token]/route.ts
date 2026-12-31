import type { ParcelRow } from "@/product/book";
import { where } from "@/product/boxes";
import { FamilyMove } from "@/product/input";
import { addText, changeLine, removeLine, restoreLine } from "@/product/lines";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { scoped } from "@/server/scoped";

/** The family lists their own box. They can't see or change names, addresses, codes or decisions. */
export const POST = visitor<ParcelRow>("parcel", async ({ visit, body }) => {
  const move = await body(FamilyMove);
  // Read again after the wait, so two quick taps never undo each other.
  const row = scoped(visit.workspaceId).get<ParcelRow>("parcel", visit.row.id), said = (action: string, what = "") => visit.record("The family", action, `${what && `${what}, `}${where(row)}`);
  if (move.do === "lang") { visit.update({ lang: move.lang }); return; }
  if (row.status !== "open") throw new Oops(409, "The store has already closed this list. Ask them to open it again.", "closed");
  if (move.do === "done") { visit.update({ listed_at: new Date().toISOString() }); said("family.done"); return; }
  if (move.do === "add") { const { added, ...c } = addText(row, move.text); visit.update({ ...c, listed_at: null }); said("family.added"); return { added }; }
  if (move.do === "remove") { const { gone, ...c } = removeLine(row, move.line); visit.update(c); said("family.removed", gone.said); return; }
  if (move.do === "restore") { const { back: _, ...c } = restoreLine(row, move.line); visit.update(c); return; }
  const { before: _b, after: _a, ...c } = changeLine(row, move.line, move.change, "The family");
  visit.update(c);
});
