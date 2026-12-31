import Database from "better-sqlite3";
import { expect, test } from "vitest";
import { fill, readScheduleB, readWords, schema, searchCodes } from "@/engine/tariff";

const row = (code: string, short: string, long: string) => `${code}    ${short.padEnd(55)}${long.padEnd(155)}NO`;
const uk = (title: string, code: string, referenced_class = "Heading") => ({ attributes: { title, goods_nomenclature_item_id: code, referenced_class } });
const text = [row("6302600010", "TOWELS", "TOILET AND KITCHEN LINEN OF TERRY FABRICS, COTTON"), row("6302600020", "TOWELS, OTHER", "OTHER TERRY LINEN, COTTON"), row("8509400015", "BLENDERS", "FOOD GRINDERS, PROCESSORS AND MIXERS, DOMESTIC"), row("9880000000", "SPECIAL", "SPECIAL")].join("\r\n");

test("reads both lists and finds a code by an everyday word", () => {
  const codes = readScheduleB(text);
  expect(codes).toEqual([{ code: "630260", name: "TOILET AND KITCHEN LINEN OF TERRY FABRICS, COTTON; OTHER TERRY LINEN, COTTON" }, { code: "850940", name: "FOOD GRINDERS, PROCESSORS AND MIXERS, DOMESTIC" }]);
  const words = readWords({ data: [uk("Bath towels", "6302000000"), uk("Smoothie maker", "8509400000", "Subheading"), uk("Meat", "0200000000", "Chapter")] });
  expect(words).toEqual([{ say: "bath towels", code: "6302" }, { say: "smoothie maker", code: "850940" }]);
  const db = new Database(":memory:"); db.exec(schema); fill(db, codes, words);
  const find = (q: string) => searchCodes(db, q).map((c) => c.code);
  expect(find("smoothie maker")).toEqual(["850940"]);
  expect(find("bath towels")[0]).toBe("630260");
  expect(find('"; drop table code; --')).toEqual([]);
  expect(find("the")).toEqual([]);
});
