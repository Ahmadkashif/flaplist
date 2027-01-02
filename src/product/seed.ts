import type { CountryId } from "../engine/rules.ts";
import type { Answers, Lang } from "../engine/types.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { dayOf, today } from "../server/zone.ts";
import { type Line, linesOf, openParcel, type ParcelRow, type Person, type Status } from "./book.ts";
import { addBox, move, where } from "./boxes.ts";
import { newLines } from "./lines.ts";
import { makePaper, paperName } from "./papers.ts";
import { workday } from "./workday.ts";

type Fix = Partial<Pick<Line, "answers" | "origin" | "cents" | "grams" | "quantity" | "text" | "code" | "good">> & { settle?: Record<string, ["paper" | "not-this" | "told", string]> };
type Story = {
  days: number; country: CountryId; lang: Lang; sender: Partial<Person>; receiver: Partial<Person>; service?: "priority" | "packet"; kind?: "gift" | "sale"; box?: number; size?: string; text: string;
  /** Answers by line, in order. */
  fix?: Fix[]; to?: Status; on?: number; why?: string; things?: number[]; papers?: ("counter" | "family" | "invoice")[]; listed?: boolean; note?: string;
};
const a = (answers: Answers, origin: string, cents?: number, settle?: Fix["settle"]): Fix => ({ answers, origin, ...(cents ? { cents } : {}), ...(settle ? { settle } : {}) });
const cotton = (who: string): Answers => ({ who, fiber: "cotton" });
const reyes = { last: "Sample-Reyes", first: "Luz", phone: "718-555-0114", email: "luz@example.com", address1: "18 Example St", city: "Woodside", state: "NY", postal: "11377" };
const reyesTo = { last: "Sample-Reyes", first: "Ramon", phone: "+63 2 0000 0142", address1: "7 Halimbawa St", city: "Quezon City", state: "Metro Manila", postal: "1100" };

/** Made-up families, one for each thing that happens at a counter. Days move with today, and finished work falls on working days. */
const stories: Story[] = [
  { days: 43, country: "PH", lang: "tl", sender: reyes, receiver: reyesTo, box: 2400, size: "18 x 14 x 12", text: "4 pcs T-shirt na koton panlalaki $7\n1 instant coffee 200 g $9\n2 bath towel $6",
    fix: [a(cotton("men"), "Bangladesh"), a({ coffee: "instant", bottle: "plastic" }, "Vietnam"), a({ bed: "cotton" }, "India")], to: "delivered", on: 19, papers: ["counter", "family"] },
  { days: 38, country: "JM", lang: "en", sender: { last: "Sample-Campbell", first: "Devon", phone: "718-555-0121", address1: "240 Example Ave", city: "Brooklyn", state: "NY", postal: "11203" }, receiver: { last: "Sample-Campbell", first: "Miss Ivy", phone: "+1 876 555 0133", address1: "12 Example Lane", city: "Mandeville", state: "Manchester", postal: "" }, box: 4400, size: "16 x 12 x 12", text: "6 socks cotton $2\n1 blender $35\n2 bath towels cotton $8",
    fix: [a({ fiber: "cotton" }, "Pakistan"), a({}, "China", undefined, { "jm-electronics": ["told", "Sender said it was in a box"] }), a({ bed: "cotton" }, "India")], to: "returned", on: 12, why: "Blender was wrapped in a towel, not in the maker's box. Whole parcel came back.", things: [1], papers: ["counter"] },
  { days: 26, country: "MX", lang: "es", sender: { last: "Sample-Morales", first: "Elena", phone: "929-555-0108", address1: "5 Example Ct", city: "Corona", state: "NY", postal: "11368" }, receiver: { last: "Sample-Morales", first: "Tomás", phone: "+52 33 0000 0119", address1: "Calle Ejemplo 44", city: "Guadalajara", state: "Jalisco", postal: "44100" }, box: 3600, size: "14 x 12 x 10", text: "2 pantalón de mezclilla para niño $14\n5 chocolate en barra $3\n1 muñeca $16",
    fix: [a({ who: "boys" }, "Mexico"), a({ chocolate: "plain" }, "United States", undefined, { "mx-chocolate": ["told", "Sender says it is a small gift"] }), a({}, "China")], to: "held", on: 14, why: "Customs in Mexico asked for the chocolate permit from the Secretary of Commerce.", things: [1], papers: ["counter", "family"] },
  { days: 9, country: "GH", lang: "en", sender: { last: "Sample-Mensah", first: "Kofi", phone: "347-555-0177", email: "kofi@example.com", address1: "31 Example Rd", city: "Bronx", state: "NY", postal: "10456" }, receiver: { last: "Sample-Mensah", first: "Abena", phone: "+233 30 000 0166", address1: "GA-000-0000 Example Close", city: "Accra", state: "Greater Accra", postal: "" }, box: 6200, size: "20 x 14 x 12", text: "3 men's cotton dress shirts $15\n1 pair leather shoes men $45\n10 notebooks $2\n4 canned corned beef $5",
    fix: [a(cotton("men"), "Vietnam"), a({ who: "men", upper: "leather" }, "India"), a({}, "United States"), a({ meat: "beef" }, "Brazil", undefined, { "gh-meat": ["told", "Factory cans, not dented"] })], to: "sent", papers: ["counter", "invoice"] },
  { days: 1, country: "GT", lang: "es", sender: { last: "Sample-Xol", first: "Marta", phone: "917-555-0150", address1: "900 Example Pl", city: "Brooklyn", state: "NY", postal: "11214" }, receiver: { last: "Sample-Xol", first: "Pedro", phone: "+502 0000 0101", address1: "4a Calle 0-00", city: "Cobán", state: "Alta Verapaz", postal: "16001" }, box: 3900, size: "14 x 12 x 10", text: "3 vestido de niña algodón $12\n2 zapatos de tela niña $18\n1 mochila $22",
    fix: [a(cotton("girls"), "Guatemala"), a({ who: "girls", upper: "cloth" }, "China"), a({ outside: "cloth" }, "Vietnam")], to: "ready", papers: ["counter", "family"] },
  { days: 0.1, country: "PH", lang: "tl", sender: reyes, receiver: reyesTo, listed: true, note: "Coming back later to pay.", text: "5 pcs T-shirt\n3 instant coffee 200 g $9\n1 shampoo $6\n2 chocolate bars $3\n1 lumang cellphone $60\n1 vitamins $15" },
  { days: 0.05, country: "DO", lang: "es", sender: { last: "Sample-Peña", first: "Yolanda", phone: "646-555-0162" }, receiver: { last: "Sample-Peña", first: "" }, text: "ropa\n2 latas de atún $2\n1 olla de aluminio $20\n1 perfume $30" },
];

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name and thing is made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const now = Date.now(), who = "Sample Owner", iso = (daysAgo: number) => new Date(now - daysAgo * 86400_000).toISOString();
  // Counted as added last month, in every time zone, so the sample leaves the visitor room to add boxes of their own.
  const before = new Date(Date.parse(`${today({ id }).slice(0, 7)}-01T00:00:00Z`) - 15 * 3600_000).toISOString(), store = "Sample Pack & Ship";
  const events: [string, string, string][] = [], again = (r: ParcelRow) => data.get<ParcelRow>("parcel", r.id);
  for (const s of stories) {
    // The two boxes still being listed came in just now. The others were done in one visit, and went with the afternoon mail.
    const at = (hour: number, minute: number) => workday({ id }, s.days, hour, minute), added = s.to ? at(10, 40) : iso(s.days);
    const lines = newLines(s.text).map((l, i) => {
      const { settle, answers, ...rest } = s.fix?.[i] ?? {};
      if (!s.fix) return l;
      const { unsure: _, ...sure } = l;
      return { ...sure, ...rest, answers: { ...l.answers, ...answers }, settled: Object.fromEntries(Object.entries(settle ?? {}).map(([k, [how, why]]) => [k, { how, why, by: who, at: added }])) };
    });
    let box = addBox({ id, data }, { country: s.country, lang: s.lang, kind: s.kind ?? "gift", service: s.service ?? "priority", sender: s.sender, receiver: s.receiver },
      { lines: JSON.stringify(lines), box_grams: s.box ?? null, size: s.size ?? "", note: s.note ?? "", listed_at: s.listed ? iso(s.days / 2) : null, created_at: added < before ? added : before });
    events.push([added, "box.added", where(box)]);
    const step = (to: Status, at: string, more: { why?: string; things?: string[] } = {}) => { box = data.update<ParcelRow>("parcel", box.id, move(data, again(box), to, { by: who, at, today: dayOf({ id }, at), ...more })); events.push([at, `box.${to}`, where(box)]); };
    if (s.to) step("ready", at(11, 5));
    for (const kind of s.papers ?? []) { await makePaper({ id, name: store, userId: null, data, sample: true }, openParcel(data, again(box)), kind, who, new Date(at(11, 10))); events.push([at(11, 10), "paper.made", `${paperName[kind]}, ${where(box)}`]); }
    if (s.to && s.to !== "ready") step("sent", at(15, 30));
    if (s.to && s.to !== "ready" && s.to !== "sent") step(s.to, workday({ id }, s.on!, 13, 15), { why: s.why, things: s.things?.map((i) => linesOf(box)[i].id) });
  }
  const put = db().prepare("insert into audit (workspace_id, user_id, user_name, action, subject, at) values (?, null, ?, ?, ?, ?)");
  for (const [at, action, subject] of events.sort((x, y) => (x[0] < y[0] ? -1 : 1))) put.run(id, who, action, subject, at);
}
