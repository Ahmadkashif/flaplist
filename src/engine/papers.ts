import type { Box, Result } from "./check.ts";
import { gapSay } from "./check.ts";
import { goodOf } from "./list.ts";
import { countries, mail, placeName } from "./rules.ts";
import { red, sheet } from "./sheet.ts";
import type { Lang, Say, Tag } from "./types.ts";
import { lbOz, showMoney, showWeight } from "./weight.ts";

export type Party = { last: string; first: string; business: string; phone: string; email: string; address1: string; address2: string; city: string; state: string; postal: string };
export type PaperOf = {
  number: number; store: string; box: Box; result: Result; sender: Party; receiver: Party; lang: Lang;
  size: string; ifUndelivered: "return" | "abandon"; readyBy: string; readyOn: string; madeOn: string; sample: boolean;
};
export const quarantine: Tag[] = ["food", "plant", "seeds", "animal", "meat", "fish", "dairy", "produce", "honey"];
export const hasQuarantine = (r: Result) => r.lines.some((l) => l.tags.some((t) => quarantine.includes(t)));
const how = { paper: "Paper in hand", "not-this": "Rule doesn't fit", told: "Checked and accepted" } as const;
const sizeOf = (s: string) => { const n = s.match(/\d+(\.\d+)?/g) ?? []; return [n[0] ?? "", n[1] ?? "", n[2] ?? ""]; };

/** The answers for the postal worksheet, PS Form 2976-R (September 2025), in the order of its blocks. It is not the form. */
export async function counterSheet(p: PaperOf) {
  const { box, result: r } = p, c = countries[box.country], s = await sheet(`Counter sheet, box ${p.number}`, "en-US", `Box ${p.number}, ${p.store}. Not a postal form.`);
  if (p.sample) s.text("SAMPLE. Made-up people and things.", { f: s.bold, color: red });
  s.text(`Box ${p.number} to ${placeName(c)}`, { size: 18, f: s.bold, gap: 2 });
  s.text(`${p.store}. Checked by ${p.readyBy} on ${p.readyOn}. Answers for PS Form 2976-R, in the order of its blocks. This sheet is not a postal form and has no barcode.`, { size: 9, gap: 8 });
  const party = (name: string, x: Party, country?: string) => {
    s.heading(name);
    s.fields([["Full last name", x.last], ["Full first name", x.first], ["Telephone", x.phone]]);
    if (x.business) s.fields([["Business name", x.business]]);
    s.fields([["Address 1", x.address1], ["Address 2", x.address2]]);
    s.fields([["City", x.city], [country ? "State or province" : "State", x.state], [country ? "Postal code" : "ZIP code", x.postal], ...(country ? [["Country", country] as [string, string]] : [])]);
  };
  party("Sender", p.sender); party("Addressee", p.receiver, c.name);
  s.heading("What is in the box");
  s.fields([["1. Category", box.kind === "gift" ? "Gift" : "Merchandise"]]);
  s.gap(6);
  s.table(["2. Description", "3. How many", "4. Weight of one", "5. Value of one", "24. HS number", "25. Made in"], [186, 48, 74, 66, 66, 80],
    r.lines.map((l, i) => { const x = box.lines[i], w = lbOz(x.grams ?? 0); return [l.description, String(x.quantity), `${w.lb} lb ${w.oz} oz`, showMoney(x.cents ?? 0), l.code, x.origin]; }), { right: [] });
  const total = lbOz(r.grams);
  s.fields([["6. Total weight", `${total.lb} lb ${total.oz} oz${box.boxGrams === null ? " (sum of the things, weigh the box)" : ""}`], ["6. Total value", showMoney(r.cents)]]);
  s.fields([["7. Sender's email", p.sender.email], ["8. Addressee's email", p.receiver.email]]);
  const filing = r.box.some((b) => b.id === "filing"), [l, w, h] = sizeOf(p.size);
  s.fields([["13. AES ITN", filing ? "Needed? More than $2,500 of one kind" : ""], ["14. AES exemption", filing ? "Ask before mailing" : "30.37(a): each kind of goods is $2,500 or less"]]);
  s.fields([["18. Length, in", l], ["19. Width, in", w], ["20. Height, in", h]]);
  s.fields([["21. Restrictions", hasQuarantine(r) ? "Food, plants or animal products inside: ask about Quarantine" : "None found"], ["22. If not delivered", p.ifUndelivered === "return" ? "Return to sender" : "Treat as abandoned"]]);
  s.text("Block 14 is right only if no export license is needed. The sender signs block 23 on the postal form.", { size: 9 });
  const flags = r.lines.flatMap((x) => x.flags.map((f) => ({ x, f }))), extra = r.box.filter((b) => b.level !== "stop");
  if (flags.length || extra.length) {
    s.heading("What was checked");
    s.table(["Thing", "Rule", "Decision"], [130, 220, 170], [
      ...flags.map(({ x, f }) => [x.description, f.say.en, f.settled ? `${how[f.settled.how]}: ${f.settled.why} (${f.settled.by}, ${f.settled.at.slice(0, 10)})` : "Not decided"]),
      ...extra.map((b) => ["The whole box", b.say.en, "For the sender to know"]),
    ], { size: 8.5 });
  }
  s.text(`Rules read on ${c.checked}: ${mail.source} and ${c.source}. The sender is responsible for the declaration, and customs decides.`, { size: 8.5 });
  return s.save();
}

const words = {
  title: { en: "My list for box", es: "Mi lista de la caja", tl: "Listahan ko ng kahon" }, to: { en: "to", es: "a", tl: "papuntang" },
  thing: { en: "Thing", es: "Cosa", tl: "Gamit" }, form: { en: "On the form, in English", es: "En el formulario, en inglés", tl: "Sa form, sa Ingles" },
  many: { en: "How many", es: "Cuántos", tl: "Ilan" }, value: { en: "Value of one", es: "Valor de uno", tl: "Halaga ng isa" }, total: { en: "Total", es: "Total", tl: "Kabuuan" },
  know: { en: "Please know", es: "Tenga en cuenta", tl: "Pakitandaan" },
  true: { en: "This is everything in the box. The values are true. I know that customs may open the box, and that a wrong list can hold it or send it back.", es: "Esto es todo lo que hay en la caja. Los valores son verdaderos. Sé que la aduana puede abrir la caja y que una lista equivocada puede retenerla o devolverla.", tl: "Ito ang lahat ng laman ng kahon. Totoo ang mga halaga. Alam kong puwedeng buksan ng customs ang kahon, at puwedeng maantala o maibalik ito kung mali ang listahan." },
  sign: { en: "Signature of the sender", es: "Firma de quien manda", tl: "Pirma ng nagpadala" }, date: { en: "Date", es: "Fecha", tl: "Petsa" },
  foot: { en: "Kept by the store.", es: "La tienda guarda esta hoja.", tl: "Itatago ng tindahan." }, sample: { en: "SAMPLE. Made-up people and things.", es: "MUESTRA. Personas y cosas inventadas.", tl: "SAMPLE. Gawa-gawa ang mga tao at gamit." },
} satisfies Record<string, Say>;
const tags = { en: "en-US", es: "es", tl: "fil" } as const;

/** The list in the sender's own language, beside the English that goes on the form, for them to read and sign. */
export async function familyList(p: PaperOf) {
  const { box, result: r, lang: g } = p, c = countries[box.country], s = await sheet(`${words.title[g]} ${p.number}`, tags[g], `${p.store}. ${words.foot[g]}`);
  if (p.sample) s.text(words.sample[g], { f: s.bold, color: red });
  s.text(`${words.title[g]} ${p.number}, ${words.to[g]} ${placeName(c, g)}`, { size: 18, f: s.bold, gap: 10 });
  s.table([words.thing[g], ...(g === "en" ? [] : [words.form[g]]), words.many[g], words.value[g]], g === "en" ? [330, 80, 110] : [170, 200, 65, 85],
    r.lines.map((l, i) => { const x = box.lines[i], name = goodOf(x.good)?.name[g]; return [g === "en" ? l.description : name ? `${name} (${x.said})` : x.said, ...(g === "en" ? [] : [l.description]), String(x.quantity), showMoney(x.cents ?? 0)]; }), { size: 10 });
  s.text(`${words.total[g]}: ${showMoney(r.cents)}, ${showWeight(r.grams)}`, { f: s.bold, size: 11, gap: 8 });
  const know = [...new Set([...r.lines.flatMap((l) => l.flags.filter((f) => f.settled?.how !== "not-this").map((f) => f.say[g])), ...r.box.map((b) => b.say[g])])];
  if (know.length) { s.heading(words.know[g]); know.forEach((k) => s.text(`- ${k}`)); }
  s.gap(10); s.text(words.true[g], { size: 11 });
  s.sign([words.sign[g], words.date[g]]);
  return s.save();
}

/** A plain invoice for a courier. */
export async function invoice(p: PaperOf) {
  const { box, result: r } = p, c = countries[box.country], s = await sheet(`Invoice, box ${p.number}`, "en-US", `Box ${p.number}, ${p.store}.`);
  if (p.sample) s.text("SAMPLE. Made-up people and things.", { f: s.bold, color: red });
  s.text(box.kind === "gift" ? "Pro forma invoice" : "Commercial invoice", { size: 18, f: s.bold, gap: 2 });
  s.text(`Box ${p.number}, ${p.madeOn}. ${box.kind === "gift" ? "Gift between private persons, not for sale. Values are for customs only." : "Goods sold."}`, { gap: 8 });
  const lines = (x: Party) => [[x.first, x.last].filter(Boolean).join(" "), x.business, x.address1, x.address2, [x.city, x.state, x.postal].filter(Boolean).join(" "), x.phone, x.email].filter(Boolean).join(", ");
  s.fields([["From", `${lines(p.sender)}, United States`], ["To", `${lines(p.receiver)}, ${c.name}`]]);
  s.gap(8);
  s.table(["Description", "HS code", "Made in", "How many", "Weight", "Each, USD", "Total, USD"], [178, 52, 74, 46, 62, 52, 56],
    r.lines.map((l, i) => { const x = box.lines[i]; return [l.description, l.code, x.origin, String(x.quantity), showWeight((x.grams ?? 0) * x.quantity), showMoney(x.cents ?? 0), showMoney((x.cents ?? 0) * x.quantity)]; }), { size: 8.5 });
  s.fields([["Total weight", showWeight(r.grams)], ["Total value, USD", showMoney(r.cents)]]);
  s.gap(10);
  s.text("I declare that the information on this invoice is true and correct.");
  s.sign(["Signature", "Name", "Date"]);
  s.text("Flaplist checked this box against US mail rules and the postal service's list for this country. It didn't check any courier's own rules.", { size: 8.5 });
  return s.save();
}

const cell = (v: string | number) => { const s = String(v), t = /^[=+\-@\t]/.test(s) ? `'${s}` : s; return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
/** One row a line, for shipping software. */
export function boxCsv(box: Box, r: Result): string {
  const head = ["description", "hs_code", "quantity", "unit_weight_oz", "unit_value_usd", "country_of_origin", "said_by_sender"];
  const rows = r.lines.map((l, i) => { const x = box.lines[i], w = lbOz(x.grams ?? 0); return [l.description, l.code, x.quantity, Math.round((w.lb * 16 + w.oz) * 10) / 10, ((x.cents ?? 0) / 100).toFixed(2), x.origin, x.said]; });
  return `\ufeff${[head, ...rows].map((x) => x.map(cell).join(",")).join("\r\n")}\r\n`;
}
/** Short words for what is still open on a line. */
export const openWords = (gaps: Parameters<typeof gapSay>[0][]) => gaps.map((g) => gapSay(g).en);
