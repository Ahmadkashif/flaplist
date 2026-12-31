import { PDFDocument } from "pdf-lib";
import { expect, test } from "vitest";
import { check, type Box, toLines } from "@/engine/check";
import { hear } from "@/engine/list";
import { boxCsv, counterSheet, familyList, invoice, type PaperOf } from "@/engine/papers";
import { countries, placeName } from "@/engine/rules";
import { safe } from "@/engine/sheet";
import { pdfText } from "./pdf-text";

const who = { last: "Sample", first: "Ana", business: "", phone: "213-555-0100", email: "", address1: "1 Example St", address2: "", city: "Los Angeles", state: "CA", postal: "90026" };
const of = (text: string): PaperOf => { const box: Box = { country: "MX", service: "priority", kind: "gift", contact: "1", boxGrams: 5000, lines: toLines(hear(text)).map((l) => ({ ...l, origin: "India", cents: l.cents ?? 100 })) }; return { number: 7, store: "Sample", box, result: check(box), sender: who, receiver: who, lang: "es", size: "18 x 14 x 12", ifUndelivered: "return", readyBy: "Ana", readyOn: "2026-12-31", madeOn: "2026-12-31", sample: true }; };

test("the three papers are real PDFs, in the right language, and grow with the list", async () => {
  const p = of("2 cotton bath towel $6"), long = of(Array(60).fill("2 cotton bath towel $6").join("\n"));
  for (const [make, lang] of [[counterSheet, "en-US"], [familyList, "es"], [invoice, "en-US"]] as const) {
    const bytes = await make(p), doc = await PDFDocument.load(bytes);
    expect(Buffer.from(bytes).toString("latin1")).toMatch(/^%PDF-/);
    expect(doc.catalog.toString()).toContain(`/Lang (${lang})`);
    expect((await PDFDocument.load(await make(long))).getPageCount()).toBeGreaterThan(doc.getPageCount());
  }
});
test("letters the PDF's fonts don't have never stop it", () => { expect(safe("Peña “ñ” – 太 ő")).toBe('Peña "ñ" - ? o'); });
test("the file for shipping software can't run as a formula", () => {
  const p = of("2 cotton bath towel $6"); p.box.lines[0].origin = "=HYPERLINK(1)"; p.box.lines[0].said = 'a "b", c';
  expect(boxCsv(p.box, p.result)).toContain(`'=HYPERLINK(1),"a ""b"", c"`);
});

const flat = async (b: Promise<Uint8Array>) => pdfText(await b).replace(/\s+/g, " ");
const forCountry = (country: Box["country"], text: string, x: Partial<PaperOf> = {}, b: Partial<Box> = {}): PaperOf => { const p = of(text), box: Box = { ...p.box, country, ...b }; return { ...p, box, result: check(box), sender: { ...who, last: "Peña Núñez" }, receiver: { ...who, city: "Cobán" }, ...x }; };
test("the words, accents and money inside the papers are right for every country", async () => {
  for (const c of Object.values(countries)) {
    const p = forCountry(c.id, "2 cotton bath towel $6.50\n1 cotton bed sheet $1200"), counter = await flat(counterSheet(p)), bill = await flat(invoice(p));
    for (const w of [`Box 7 to ${placeName(c)}`, "Peña Núñez", "Cobán", "Cotton terry towels", "630260", "$6.50", "$1,200.00", "$1,213.00", "India", c.source]) expect(counter, `${c.id}: ${w}`).toContain(w);
    for (const w of ["Peña Núñez", c.name, "Pro forma invoice", "$13.00", "$1,213.00"]) expect(bill, `${c.id}: ${w}`).toContain(w);
    expect(counter + bill).not.toContain("?1");
  }
});
test("the list to sign speaks the sender's language", async () => {
  const p = (lang: PaperOf["lang"]) => flat(familyList(forCountry("DO", "2 cotton bath towel $6.50", { lang })));
  const [en, es, tl] = await Promise.all([p("en"), p("es"), p("tl")]);
  expect(en).toContain("My list for box 7, to the Dominican Republic"); expect(en).toContain("Signature of the sender"); expect(en).toContain("Page 1 of 1");
  expect(es).toContain("Mi lista de la caja 7, a República Dominicana"); expect(es).toContain("Cuántos"); expect(es).toContain("Página 1 de 1"); expect(es).toContain("Cotton terry towels");
  expect(tl).toContain("Listahan ko ng kahon 7, papuntang Dominican Republic"); expect(tl).toContain("Pirma ng nagpadala"); expect(tl).toContain("Pahina 1 ng 1");
  for (const t of [en, es, tl]) expect(t).toContain("$13.00");
});
test("a sale, an abandoned box and a decision are printed as chosen", async () => {
  const p = forCountry("PH", "1 chocolate bar $3", { ifUndelivered: "abandon", sample: false }, { kind: "sale" });
  p.box.lines[0].settled = { [p.result.lines[0].flags[0].rule]: { how: "told", why: "Sender accepts the risk", by: "Ana", at: "2026-12-31T00:00:00Z" } } as never;
  p.result = check(p.box);
  const t = await flat(counterSheet(p));
  for (const w of ["Merchandise", "Treat as abandoned", "Checked and accepted: Sender accepts the risk (Ana, 2026-12-31)"]) expect(t).toContain(w);
  expect(t).not.toContain("SAMPLE"); expect(await flat(invoice(p))).toContain("Commercial invoice");
});
