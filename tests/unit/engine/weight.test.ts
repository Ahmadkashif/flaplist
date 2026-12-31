import { expect, test } from "vitest";
import { lbOz, parseMoney, parseWeight, showMoney, showWeight } from "@/engine/weight";

test("weights", () => {
  expect(["1 lb 4 oz", "20 oz", "20", "500 g", "0,5 kg", "2 libras", "heavy", "", "0", "3 stone"].map(parseWeight)).toEqual([567, 567, 567, 500, 500, 907, null, null, null, null]);
  expect([lbOz(453.59237), lbOz(453), lbOz(1)]).toEqual([{ lb: 1, oz: 0 }, { lb: 1, oz: 0 }, { lb: 0, oz: 0.1 }]);
  expect([showWeight(567), showWeight(907), showWeight(100)]).toEqual(["1 lb 4 oz", "2 lb", "3.5 oz"]);
});
test("money", () => {
  expect(["12", "12.5", "$1,200", "12,50", "free", "1.234"].map(parseMoney)).toEqual([1200, 1250, 120000, 1250, null, null]);
  expect(showMoney(123456)).toBe("$1,234.56");
});
