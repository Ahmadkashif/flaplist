import type { PaperRow, ParcelRow } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { paperName } from "@/product/papers";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const DELETE = api(({ ws, params }) => {
  const paper = ws.data.get<PaperRow>("paper", params.id, "That paper");
  assertCanDelete(ws, ws.data.get<ParcelRow>("parcel", paper.parcel_id), `Box ${paper.number} was sent.`);
  ws.data.remove("paper", paper.id);
  if (ws.data.find("file", paper.file_id)) deleteFile(ws.id, paper.file_id);
  ws.record("paper.deleted", `${paperName[paper.kind]}, Box ${paper.number}`);
});
