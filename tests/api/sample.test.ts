import { expect, test } from "vitest";
import { db } from "@/server/db";
import { newBox } from "./box";
import { Browser } from "./helpers";

test("the sample has a box at every step, with papers, warnings and history", async () => {
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const { boxes } = await s.ok("GET", "/api/boxes");
  expect(boxes.map((b: { status: string }) => b.status).sort()).toEqual(["delivered", "held", "open", "open", "ready", "returned", "sent"]);
  const files = db().prepare("select id, name from file").all() as { id: string; name: string }[];
  expect(files).toHaveLength(9);
  for (const f of files) expect((await s.get(`/api/files/${f.id}`)).status).toBe(200);
  expect(db().prepare("select good, how from trouble order by good").all()).toEqual([{ good: "blender", how: "returned" }, { good: "chocolate", how: "held" }]);
  expect((db().prepare("select count(*) n from audit").get() as { n: number }).n).toBeGreaterThan(25);
  // There is still room for the visitor's own box.
  expect((await s.post("/api/boxes", newBox())).status).toBe(200);
});
