import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";

const swaps: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u00a0": " " };
/** The PDF's built-in fonts hold western letters only. Accents outside them are dropped and anything else becomes a question mark. */
export const safe = (s: string) => [...s.normalize("NFC")].map((c) => swaps[c] ?? (c.charCodeAt(0) < 32 ? " " : c.codePointAt(0)! < 256 ? c : c.normalize("NFD")[0].codePointAt(0)! < 256 ? c.normalize("NFD")[0] : "?")).join("");
export const ink = rgb(0.1, 0.12, 0.2), red = rgb(0.72, 0.1, 0.12), grey = rgb(0.36, 0.38, 0.45), rule = rgb(0.75, 0.77, 0.82);

/** A page that is filled from the top down and starts a new one when it is full. */
export async function sheet(title: string, lang: string, foot: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(safe(title)); doc.setProducer("Flaplist"); doc.setCreator("Flaplist"); doc.setLanguage(lang);
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 612, H = 792, M = 46;
  let page!: PDFPage, y = 0;
  const add = () => { page = doc.addPage([W, H]); y = H - M; };
  const room = (h: number) => { if (y - h < M + 14) add(); };
  const wrap = (s: string, f: PDFFont, size: number, width: number) => {
    const out: string[] = [];
    let line = "";
    for (let word of safe(s).split(/\s+/)) {
      while (f.widthOfTextAtSize(word, size) > width) { let n = word.length; while (n > 1 && f.widthOfTextAtSize(word.slice(0, n), size) > width) n--; if (line) { out.push(line); line = ""; } out.push(word.slice(0, n)); word = word.slice(n); }
      const joined = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(joined, size) > width) { out.push(line); line = word; } else line = joined;
    }
    return [...out, line];
  };
  const text = (s: string, { size = 10, f = font, color = ink, gap = 4, x = M, width = W - 2 * M } = {}) => {
    for (const l of wrap(s, f, size, width)) { room(size * 1.4); y -= size * 1.4; page.drawText(l, { x, y: y + size * 0.3, size, font: f, color }); }
    y -= gap;
  };
  const heading = (s: string) => { room(46); y -= 8; text(s, { size: 12.5, f: bold, gap: 3 }); };
  /** Small name above, answer below, side by side. `widths` are shares of the page. */
  const fields = (cells: [name: string, answer: string][], widths = cells.map(() => 1)) => {
    const all = widths.reduce((a, b) => a + b, 0), w = widths.map((v) => ((W - 2 * M) * v) / all);
    const parts = cells.map(([, a], i) => wrap(a || " ", bold, 10.5, w[i] - 12)), h = 16 + Math.max(...parts.map((p) => p.length)) * 14;
    room(h);
    let x = M;
    cells.forEach(([name], i) => {
      page.drawRectangle({ x, y: y - h, width: w[i], height: h, borderColor: rule, borderWidth: 0.7 });
      page.drawText(safe(name), { x: x + 5, y: y - 10, size: 7.5, font, color: grey });
      parts[i].forEach((t, k) => page.drawText(t, { x: x + 5, y: y - 23 - k * 14, size: 10.5, font: bold, color: ink }));
      x += w[i];
    });
    y -= h;
  };
  const table = (heads: string[], widths: number[], rows: string[][], { size = 9, right = [] as number[] } = {}) => {
    const line = (cells: string[], f: PDFFont) => {
      const parts = cells.map((c, i) => wrap(c, f, size, widths[i] - 8)), h = Math.max(...parts.map((p) => p.length)) * size * 1.35 + 7, before = page;
      room(h);
      if (page !== before && f !== bold) line(heads, bold);
      let at = M;
      parts.forEach((p, i) => { p.forEach((t, k) => page.drawText(t, { x: right.includes(i) ? at + widths[i] - 8 - f.widthOfTextAtSize(t, size) : at, y: y - 10 - k * size * 1.35, size, font: f, color: ink })); at += widths[i]; });
      y -= h;
      page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: rule });
    };
    room(40); line(heads, bold); rows.forEach((r) => line(r, font)); y -= 6;
  };
  const sign = (names: string[]) => {
    room(60); y -= 42;
    const w = (W - 2 * M - 20 * (names.length - 1)) / names.length;
    names.forEach((n, i) => { const x = M + i * (w + 20); page.drawLine({ start: { x, y }, end: { x: x + w, y }, thickness: 0.8, color: ink }); page.drawText(safe(n), { x, y: y - 11, size: 8.5, font, color: grey }); });
    y -= 20;
  };
  add();
  const save = async () => {
    const pages = doc.getPages(), count = lang === "es" ? ["Página", "de"] : lang === "fil" ? ["Pahina", "ng"] : ["Page", "of"];
    pages.forEach((p, i) => p.drawText(safe(`${foot} ${count[0]} ${i + 1} ${count[1]} ${pages.length}.`), { x: M, y: 28, size: 8, font, color: grey }));
    return new Uint8Array(await doc.save());
  };
  return { text, heading, fields, table, sign, save, bold, gap: (n: number) => { y -= n; } };
}
