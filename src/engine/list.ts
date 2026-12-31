import { asks } from "./asks.ts";
import { goods, vague } from "./goods.ts";
import type { Answers, AskId, Good, Lang, Tag } from "./types.ts";

/** Lower case, no accents, plain spaces. Keeps ñ apart only where it changes the word (not needed here). */
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").replace(/[’`]/g, "'").replace(/'s\b|s'(?=\s|$)/g, "s").replace(/[^a-z0-9'&.$%/+-]+/g, " ").replace(/\s+/g, " ").trim();

const byId = new Map(goods.map((g) => [g.id, g]));
export const goodOf = (id: string | null | undefined): Good | undefined => (id ? byId.get(id) : undefined);

/** A rough stem, the same for the list and for what people type. "camisetas" and "camiseta" meet, so do "watches" and "watch". */
const stem = (w: string) => (w.length > 4 && /(ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2) : w.length > 5 && /[lrndz]es$/.test(w) && !/(les|res)$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
/** Words that carry no meaning for the match, in three languages. */
const small = new Set("a an the of for with in my and de del la el los las un una unos unas para con mi mis en y ng mga na sa ang si ni ko para kay may pack packs box boxes bottle bottles jar jars bag piece pieces pcs pc pair pairs set size small medium large big xl paquete paquetes caja cajas botella botellas frasco frascos pieza piezas par pares piraso pares kahon bote pakete pack balot each cada uno ea bawat isa at o or".split(" "));
const toks = (s: string) => plain(s).split(/[ /+-]+/).map((w) => w.replace(/^[.'$]+|[.'$]+$/g, "")).filter(Boolean);

type Phrase = { id: string; words: string[]; raw: string; vague: boolean };
const phrases: Phrase[] = [
  ...goods.flatMap((g) => [...new Set([...g.words, plain(g.name.en), plain(g.name.es), plain(g.name.tl)])].map((w) => ({ id: g.id, raw: w, words: toks(w).map(stem), vague: false }))),
  ...Object.entries(vague).flatMap(([id, v]) => v.say.split("|").map((w) => ({ id, raw: w, words: toks(w).map(stem), vague: true }))),
].filter((p) => p.words.length > 0);
const first = new Map<string, Phrase[]>();
for (const p of phrases) first.set(p.words[0], [...(first.get(p.words[0]) ?? []), p]);
const known = [...new Set(phrases.flatMap((p) => p.words))].filter((w) => w.length >= 5);

/** One letter wrong, missing, extra or swapped. */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}

export type Match = {
  id: string | null; vague: string | null; others: string[];
  /** False when words were left over or a spelling was guessed. A person then says yes or no. */
  sure: boolean;
};
/** Words between two things that make the first one the main thing: "funda de celular", "box for pens". */
const links = new Set("of for with in de del para con ng na sa without sin from ni".split(" "));
/** Words that describe but never change what the thing is. */
const fluff = new Set("red blue green black white pink yellow brown gray grey purple orange gold silver rojo roja azul verde negro negra blanco blanca rosa amarillo cafe gris morado pula puti itim asul berde dilaw new used old nuevo nueva usado usada bago luma gamit brand cheap nice good big small large medium little mini xl xs s m l grande chico chica pequeno pequena mediano maliit malaki long short largo corto sleeve sleeves manga mangas kids kid adult adults children niño para retail family assorted different various surtido plain regular size dozen pack plastic ball point".split(" "));

/** Words that say a food is canned, dried or made into something else. */
const kept = new Set("can canned tin tinned lata latang enlatado enlatada jarred pickled dried dry dehydrated freeze seco seca deshidratado deshidratada tuyo tuyong pinatuyong powder powdered polvo pulbos sauce paste snack".split(" "));

/** Which of our goods a phrase means. The longest run of words wins. When two are as long, English puts the main thing last ("laptop bag"), unless a linking word says otherwise ("funda de laptop"). */
export function match(text: string): Match {
  let guessed = false;
  const words = toks(text).map(stem).map((w) => {
    if (w.length < 5 || first.has(w) || known.includes(w) || /\d/.test(w) || attribute.has(w)) return w;
    const close = known.filter((k) => k[0] === w[0] && near(w, k));
    // Two spellings of one thing ("shampoo", "shampu") are still one guess.
    if (close.length === 1 || (close.length > 1 && new Set(close.flatMap((k) => phrases.filter((p) => p.words.includes(k)).map((p) => p.id))).size === 1)) { guessed = true; return close[0]; }
    return w;
  });
  const hits: { p: Phrase; at: number; end: number; size: number }[] = [];
  words.forEach((w, at) => {
    for (const p of first.get(w) ?? []) {
      // Small words may sit between: "jabón de baño" and "jabón baño".
      let j = at + 1, ok = true;
      for (const need of p.words.slice(1)) {
        while (j < words.length && words[j] !== need && small.has(words[j]) && !small.has(need)) j++;
        if (words[j] !== need) { ok = false; break; }
        j++;
      }
      if (ok) hits.push({ p, at, end: j, size: p.words.filter((x) => !small.has(x)).length * 10 + p.words.join("").length / 100 });
    }
  });
  const real = hits.filter((h) => !h.p.vague && (!h.p.words.every((x) => small.has(x)) || hits.every((o) => o.p.words.every((x) => small.has(x)))));
  const linked = (a: number, b: number) => words.slice(Math.min(a, b), Math.max(a, b)).some((w) => links.has(w));
  real.sort((a, b) => Math.floor(b.size) - Math.floor(a.size) || (linked(a.at, b.at) ? a.at - b.at : b.at - a.at) || b.size - a.size);
  if (real.length) {
    // Beef in a can isn't fresh beef, so we ask what it is instead of refusing it.
    const tags = goodOf(real[0].p.id)?.tags ?? [];
    if (tags.includes("food") && tags.includes("perishable") && words.some((w) => kept.has(w))) return { id: null, vague: null, others: [], sure: false };
    const top = real[0], used = new Set(real.filter((h) => h.p.id === top.p.id).flatMap((h) => Array.from({ length: h.end - h.at }, (_, k) => h.at + k)));
    const over = words.filter((w, i) => !used.has(i) && !small.has(w) && !links.has(w) && !fluff.has(w) && !asked(top.p.id).has(w) && !/^[\d.$%]+$/.test(w));
    // "Laptop bag" and "toy box" may be the bag and the box, not what goes in them.
    const holder = /^(bag|box)$/.test(words.at(-1)!) && top.end === words.length - 1 && !used.has(words.length - 1);
    return { id: top.p.id, vague: null, others: [...new Set(real.map((h) => h.p.id))].filter((x) => x !== top.p.id).slice(0, 3), sure: over.length === 0 && !guessed && !holder };
  }
  const empty = hits.filter((h) => h.p.vague).sort((a, b) => b.size - a.size);
  return { id: null, vague: empty[0]?.p.id ?? null, others: [], sure: false };
}
const answerWords = (ids: AskId[]) => new Set(ids.flatMap((q) => asks[q].choices.flatMap((c) => c.words.flatMap((w) => toks(w).map(stem)))));
const attribute = answerWords(Object.keys(asks) as AskId[]);
const askedCache = new Map<string, Set<string>>();
const asked = (id: string) => askedCache.get(id) ?? askedCache.set(id, answerWords([...(byId.get(id)?.ask ?? []), "who", "fiber", "state"])).get(id)!;

/** Answers the text already gives. "3 camisetas de algodón para hombre" needs no question. */
export function answersIn(good: Good, text: string): Answers {
  const words = ` ${toks(text).map(stem).join(" ")} `, out: Answers = {};
  for (const id of good.ask ?? []) {
    const found = asks[id].choices.flatMap((c) => c.words.map((w) => ({ c, w: toks(w).map(stem).join(" ") }))).filter((x) => x.w && words.includes(` ${x.w} `)).sort((a, b) => b.w.length - a.w.length);
    if (found[0]) out[id] = found[0].c.id;
  }
  // "Kids" can be either: only the wish to skip a question would call it boys.
  if (out.who === "boys" && /\b(kids?|child(ren)?s?|bata|pambata|ninos)\b/.test(plain(text)) && !/\bboys?\b/.test(plain(text))) delete out.who;
  return out;
}
export const missing = (good: Good, a: Answers): AskId[] => (good.ask ?? []).filter((q) => !a[q] || !asks[q].choices.some((c) => c.id === a[q]));

export function codeOf(good: Good, a: Answers): string | null {
  if (typeof good.code === "string") return good.code;
  if (missing(good, a).length > 0) return null;
  const have = Object.fromEntries((good.ask ?? []).map((q) => [q, a[q]!]));
  for (const [key, code] of good.code) {
    const parts = key.split(",");
    // Each part names an answer to one of the questions, in the order they are asked.
    const vals = Object.values(have);
    if (parts.every((p) => p === "*" || vals.includes(p))) return code;
  }
  return null;
}
export function describe(good: Good, a: Answers): string {
  const s = good.en.replace(/\{(\w+)\}/g, (_, q: AskId) => asks[q].choices.find((c) => c.id === a[q])?.put ?? "").replace(/\s+/g, " ").replace(/ ,/g, ",").replace(/,+/g, ",").replace(/,\s*$/, "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export function tagsOf(good: Good, a: Answers): Tag[] {
  const t = new Set(good.tags ?? []);
  for (const q of good.ask ?? []) for (const x of asks[q].choices.find((c) => c.id === a[q])?.tags ?? []) t.add(x);
  return [...t];
}

const numbers: Record<string, number> = Object.fromEntries(
  ["one un una uno isa isang a an|1", "two dos dalawa dalawang|2", "three tres tatlo tatlong|3", "four cuatro apat na apat|4", "five cinco lima limang|5", "six seis anim|6", "seven siete pito pitong|7", "eight ocho walo walong|8", "nine nueve siyam|9", "ten diez sampu sampung|10", "eleven once|11", "twelve doce dozen docena dosena|12", "fifteen quince|15", "twenty veinte|20"]
    .flatMap((x) => { const [w, n] = x.split("|"); return w.split(" ").filter((y) => y !== "na").map((y) => [y, Number(n)] as [string, number]); }),
);
const gramsIn: Record<string, number> = { g: 1, gr: 1, gram: 1, grams: 1, gramo: 1, gramos: 1, gramo_: 1, kg: 1000, kilo: 1000, kilos: 1000, kilogram: 1000, kilograms: 1000, kilogramos: 1000, lb: 453.592, lbs: 453.592, pound: 453.592, pounds: 453.592, libra: 453.592, libras: 453.592, oz: 28.3495, ounce: 28.3495, ounces: 28.3495, onza: 28.3495, onzas: 28.3495 };

export type Heard = {
  /** The words as they were given. */
  said: string;
  good: string | null;
  vague: string | null;
  others: string[];
  /** False when a person should say yes to our reading. */
  sure: boolean;
  answers: Answers;
  quantity: number;
  /** Weight of one, in grams, when it was given. */
  grams: number | null;
  /** Value of one, in cents, when it was given. */
  cents: number | null;
};

const dec = (s: string) => Number(s.replace(",", "."));

const joined = goods.flatMap((g) => g.words).filter((w) => / (and|y|e|at) /.test(w)).map((w) => new RegExp(w.replace(/\s+/g, "\\s+"), "gi"));

/** Splits a list into things. Commas inside numbers stay. */
export function split(text: string): string[] {
  // "Pork and beans" is one thing, so names that hold an "and" are kept whole.
  const kept = joined.reduce((t, re) => t.replace(re, (m) => m.replace(/\s+/g, "\u00a0")), text.normalize("NFC"));
  return kept.split(/\r?\n|;|•|\u2022|,(?!\d{1,2}(?!\d))|[ \t]+(?:and|y|e|at|tapos|saka|plus|&)[ \t]+(?=\S)|\.\s+(?=[A-ZÁÉÍÓÚÑ0-9])/)
    .map((s) => s.replace(/\u00a0/g, " ").replace(/^[\s\-*.)]+|[\s.]+$/g, "").trim()).filter((s) => /[a-zA-ZÀ-ÿ]/.test(s));
}

export function hear(text: string): Heard[] {
  return split(text).map((said) => {
    let s = ` ${plain(said)} `;
    let cents: number | null = null, whole = false, grams: number | null = null, quantity = 0;
    // Money: $15, 15 dollars, 15 dólares, 15 dolyar. "each", "cada", "bawat isa" mean one of them.
    s = s.replace(/(?:us)?\$ ?(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?) ?(?:dollars?|dolares|dolar|dolyar|usd|bucks)\b/, (_, a, b) => { cents = Math.round(dec(a ?? b) * 100); return " "; });
    if (cents !== null) { const each = /\b(each|ea|apiece|cada una?|c\/u|cada|bawat isa|isa)\b/.test(s); whole = !each && /\b(total|all|todo|todos|todas|lahat|in total)\b/.test(s); s = s.replace(/\b(each|ea|apiece|cada una?|c\/u|bawat isa|total|for all|en total|lahat|worth|valor|value)\b/g, " "); }
    // Weight: 2 lb, 500 g, 1,5 kg.
    s = s.replace(/(\d+(?:[.,]\d+)?) ?-?(kilogramos|kilograms?|kilos?|kg|gramos?|grams?|gr|g|pounds?|lbs?|libras?|ounces?|oz|onzas?)\b/, (_, n, u) => { grams = Math.round(dec(n) * gramsIn[u]); return " "; });
    // How many: "3", "x3", "3x", "(3)", or a number word at the start.
    s = s.replace(/(?:^|\s)(?:x ?(\d{1,3})|(\d{1,3}) ?x|(\d{1,3})(?: ?(?:pcs?|pieces?|piezas?|piraso|pack|ct|packs|pares|pairs?|cans?|bottles?|boxes|bags?|latas?|botellas?|cajas?|paquetes?))?)(?=\s|$)/, (m, a, b, c) => { quantity = Number(a ?? b ?? c); return /\d ?(pc|pie|pir|pack|ct|x|par|pair)/.test(m) || a || b ? " " : m.replace(/\d+/, " "); });
    if (!quantity) {
      const w = s.trim().split(" "), at = w.findIndex((x) => x in numbers);
      if (at === 0 || (at === 1 && ["half", "ang", "mga"].includes(w[0]))) { quantity = numbers[w[at]]; if (/^(dozen|docena|dosena)$/.test(w[at + 1] ?? "")) { quantity = quantity * 12; w.splice(at + 1, 1); } w.splice(at, 1); s = ` ${w.join(" ")} `; }
      else if (/\b(dozen|docena|dosena)\b/.test(s)) quantity = 12;
    } else if (/^\s*(dozen|docenas?|dosena)\b/.test(s)) { quantity *= 12; s = s.replace(/\b(dozen|docenas?|dosena)\b/, " "); }
    const m = match(s), good = goodOf(m.id);
    quantity = Math.min(Math.max(quantity || 1, 1), 999);
    if (whole && cents !== null) cents = Math.round(cents / quantity);
    return { said, good: m.id, vague: m.vague, others: m.others, sure: m.sure, answers: good ? answersIn(good, `${said}`) : {}, quantity, grams, cents };
  });
}

/** Which of the three languages a list is most likely in. Used only to greet the family, never to decide a line. */
export function langOf(text: string): Lang {
  const w = ` ${plain(text)} `, n = (re: RegExp) => (w.match(re) ?? []).length;
  const es = n(/ (de|para|con|una?|camisetas?|zapatos|nino|nina|latas?|jabon|usado|cada) /g), tl = n(/ (ng|mga|na|sa|para sa|damit|sapatos|de lata|gamit|piraso|sabon|isang|dalawang) /g);
  return es > tl && es > 0 ? "es" : tl > 0 ? "tl" : "en";
}
