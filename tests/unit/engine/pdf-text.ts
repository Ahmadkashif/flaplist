import { inflateSync } from "node:zlib";
/** The words drawn on a PDF of ours, one per line, in the order they were drawn. */
export function pdfText(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes), out: string[] = [], win = new TextDecoder("windows-1252");
  for (let at = raw.indexOf("stream\n"); at >= 0; at = raw.indexOf("stream\n", at + 7)) {
    if (raw.subarray(at - 3, at).toString() === "end") continue;
    let body: string;
    try { body = inflateSync(raw.subarray(at + 7, raw.indexOf("endstream", at))).toString("latin1"); } catch { continue; }
    for (const [, hex] of body.matchAll(/<([0-9A-F]+)>\s*Tj/gi)) out.push(win.decode(Buffer.from(hex, "hex")));
  }
  return out.join("\n");
}
