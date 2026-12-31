import { expect, test } from "vitest";
import { asks } from "@/engine/asks";
import { goods } from "@/engine/goods";
import { codeOf, describe, hear, match, missing, near, split } from "@/engine/list";

test("reads the same thing in three languages", () => {
  const got = ["3 men's cotton t-shirts", "3 camisetas de algodón para hombre", "3 kamiseta na koton panlalaki"].map((t) => hear(t)[0]);
  for (const h of got) expect(h).toMatchObject({ good: "t-shirt", quantity: 3, answers: { who: "men", fiber: "cotton" } });
});
test("quantity, weight and money, however they are written", () => {
  expect(hear("2 latas de atún $1.50")[0]).toMatchObject({ quantity: 2, cents: 150 });
  expect(hear("una docena de calcetines")[0]).toMatchObject({ quantity: 12, good: "socks" });
  expect(hear("4 towels $20 total")[0]).toMatchObject({ quantity: 4, cents: 500 });
  expect(hear("rice 5 lb")[0]).toMatchObject({ quantity: 1, grams: 2268 });
  expect(hear("arroz 1,5 kg")[0]).toMatchObject({ grams: 1500 });
  expect(hear("dalawang tuwalya")[0]).toMatchObject({ quantity: 2, good: "towel" });
});
test("splits a list and drops nothing", () => {
  expect(split("camisa, 2 jabón y toallas\nzorgblatt")).toEqual(["camisa", "2 jabón", "toallas", "zorgblatt"]);
  expect(split("pork and beans, soap")).toEqual(["pork and beans", "soap"]);
  expect(hear("zorgblatt")[0]).toMatchObject({ said: "zorgblatt", good: null });
});
test("the main thing wins, and a guess is marked as one", () => {
  expect(match("laptop bag").id).toBe("backpack");
  // The box itself, or what is in it? A person says.
  for (const t of ["toy box", "jewelry box", "coffee bag"]) expect([t, match(t).sure]).toEqual([t, false]);
  expect(match("bag of coffee").sure).toBe(true);
  expect(match("funda de celular").id).not.toBe("phone");
  expect(match("shampo")).toMatchObject({ id: "shampoo", sure: false });
  expect([near("towel", "towle"), near("towel", "tower"), near("towel", "tunnel")]).toEqual([true, true, false]);
});
test("every good gets a six-digit code and a plain description for every answer", () => {
  expect(goods.length).toBe(248);
  for (const g of goods) {
    let all: Record<string, string>[] = [{}];
    for (const q of g.ask ?? []) all = all.flatMap((a) => asks[q].choices.map((c) => ({ ...a, [q]: c.id })));
    for (const a of all) { expect([g.id, a, missing(g, a)]).toEqual([g.id, a, []]); expect([g.id, a, /^\d{6}$/.test(codeOf(g, a) ?? "")]).toEqual([g.id, a, true]); expect(describe(g, a)).toMatch(/^[A-Z0-9][^{}]+$/); }
  }
});
