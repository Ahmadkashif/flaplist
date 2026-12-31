import { expect, test } from "vitest";
import { db } from "@/server/db";
import { whole } from "./box";
import { join, signUp } from "./helpers";

test("a member can't delete a paper that was made for a box", async () => {
  const o = await signUp(), m = await join(o), { box } = await whole(o), { paper } = await o.ok("POST", `/api/boxes/${box.id}/papers`, { kind: "family" });
  const { file_id } = db().prepare("select file_id from paper where id = ?").get(paper.id) as { file_id: string };
  expect((await m.call("DELETE", `/api/files/${file_id}`)).status).toBe(409);
  expect((await o.get(`/api/files/${file_id}`)).status).toBe(200);
});
