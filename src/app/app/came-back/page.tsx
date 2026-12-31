import type { Metadata } from "next";
import Link from "next/link";
import { countries } from "@/engine/rules";
import type { ParcelRow, TroubleRow } from "@/product/book";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Came back" };
export default async function Page() {
  const ws = await pageWorkspace(), all = ws.data.list<TroubleRow>("trouble", { desc: true }), sent = ws.data.list<ParcelRow>("parcel").filter((b) => ["delivered", "held", "returned"].includes(b.status));
  return (
    <><h1>What came back, and why</h1><p className="lead">When customs holds a box or sends it back, you write down what they said. The next box with the same thing for the same country shows it.</p>
      {sent.length > 0 && <p>{sent.filter((b) => b.status === "delivered").length} of your {sent.length} finished {sent.length === 1 ? "box" : "boxes"} arrived without trouble.</p>}
      {!all.length && <p>Nothing has come back. When something does, open that box and choose “It came back”. <Link href="/app">See the boxes</Link></p>}
      {Object.values(countries).map((c) => { const here = all.filter((t) => t.country === c.id); return here.length > 0 && <section key={c.id}><h2>{c.name}</h2><ul className="plainlist">{here.map((t) => <li key={t.id}><span><b>{t.name[0].toUpperCase() + t.name.slice(1)}</b> {t.how === "held" ? "was held" : "was sent back"} on {t.created_at.slice(0, 10)}, <Link href={`/app/b/${t.parcel_id}`}>box {t.parcel_number}</Link>. {t.why}</span></li>)}</ul></section>; })}</>
  );
}
