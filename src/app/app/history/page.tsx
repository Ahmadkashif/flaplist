import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { zoneOf } from "@/server/zone";

export const metadata: Metadata = { title: "History" };

const said: Record<string, string> = {
  "box.added": "started a box", "box.changed": "changed a box", "box.open": "opened a box again", "box.ready": "marked a box ready", "box.sent": "marked a box as sent", "box.unsent": "took back that a box was sent", "box.delivered": "wrote that a box arrived", "box.held": "wrote that customs held a box", "box.returned": "wrote that a box came back", "box.copied": "copied a box", "box.deleted": "deleted a box",
  "line.added": "added things", "line.changed": "corrected a thing", "line.settled": "made a decision", "line.removed": "took something out", "line.restored": "put something back", "line.origin": "filled in where things were made",
  "family.done": "finished the list by phone", "family.added": "added things by phone", "family.changed": "corrected a thing by phone", "family.removed": "took something out by phone", "family.restored": "put something back by phone",
  "paper.made": "made a paper", "paper.deleted": "deleted a paper", "link.made": "made a link", "link.renewed": "replaced a link", "link.stopped": "switched off a link", "file.deleted": "deleted a file", "workspace.zone": "changed the time zone",
};
const names: Record<string, string> = { status: "step", country: "country", lang: "language", service: "service", kind: "gift or sale", box_grams: "weight in grams", size: "size", note: "note", if_undelivered: "if nobody takes it", quantity: "how many", cents: "value in cents", grams: "weight in grams", origin: "made in", text: "words", code: "code" };
/** What a correction changed, in a few words. The full record is in the export. */
function changed(before: string | null, after: string | null) {
  if (!before || !after) return "";
  try {
    const a = JSON.parse(before), b = JSON.parse(after), short = (v: unknown) => (v === null || v === "" ? "empty" : String(v).slice(0, 40));
    const list = Object.keys(b).filter((k) => names[k] && k in a).map((k) => `${names[k]} from ${short(a[k])} to ${short(b[k])}`);
    return list.length ? `: ${list.join(", ")}` : "";
  } catch { return ""; }
}

export default async function Page() {
  const ws = await pageWorkspace(), when = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: zoneOf(ws).zone });
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this store. The full record is in the export.</p>
      <ul className="plainlist num">{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><span><time dateTime={h.at}>{when.format(new Date(h.at))}</time> {h.user_name}: {said[h.action] ?? h.action.replace(".", " ")}{h.subject && h.subject !== "box" && `, ${h.subject}`}{changed(h.before, h.after)}</span></li>
      ))}</ul>
    </>
  );
}
