import type { Metadata } from "next";
import Link from "next/link";
import { Act } from "@/client/box-parts";
import { placeName } from "@/engine/rules";
import { showMoney, showWeight } from "@/engine/weight";
import { nameOf, openParcel, type ParcelRow } from "@/product/book";
import { standing } from "@/product/look";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Boxes" };
const shelf: [string, string, ParcelRow["status"][]][] = [["counter", "On the counter", ["open", "ready"]], ["way", "On the way", ["sent"]], ["done", "Finished", ["delivered", "held", "returned"]]];

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), q = String((await searchParams).q ?? "").trim().slice(0, 80), low = q.toLowerCase();
  const rows = ws.data.list<ParcelRow>("parcel", { order: "number", desc: true }), all = rows.map((r) => openParcel(ws.data, r));
  if (!all.length) return (
    <><h1>Start your first box</h1><p className="lead">Pick the country, then type what is in it the way the family says it. We ask only what is missing.</p>
      <div className="row"><Link className="button primary" href="/app/new">New box</Link></div></>
  );
  const shown = all.filter((o) => !low || `${o.row.family} ${nameOf(o.receiver)} ${o.receiver.city} ${o.country.name} box ${o.row.number} ${o.sender.phone}`.toLowerCase().includes(low));
  const wait = all.filter((o) => o.row.status === "open").length;
  return (
    <>
      <div className="head"><div><h1>{wait ? `${wait} ${wait === 1 ? "box" : "boxes"} being listed` : "No box is waiting"}</h1></div><Link className="button primary" href="/app/new">New box</Link></div>
      <form className="find" role="search"><label htmlFor="q">Find a family, city or box number</label><div className="row"><input id="q" name="q" type="search" defaultValue={q} maxLength={80} /><button type="submit">Find</button>{q && <Link href="/app">Show all</Link>}</div></form>
      {q && !shown.length && <p>Nothing matches “{q}”. Check the spelling, or search for the last name only.</p>}
      {shelf.map(([key, name, st]) => { const on = shown.filter((o) => st.includes(o.row.status)); return on.length > 0 && (
        <section key={key} aria-labelledby={`s-${key}`}><h2 id={`s-${key}`}>{name}</h2>
          <ul className="shelf">{on.map((o) => { const s = standing(o), r = o.row; return (
            <li key={r.id} className={s.tone}><Link href={`/app/b/${r.id}`}>
              <span className="tag">{r.number}</span>
              <span className="to"><strong>{r.family || "No name yet"}</strong><span>to {placeName(o.country)}{o.receiver.city && `, ${o.receiver.city}`}</span></span>
              <span className="sum">{o.lines.length} {o.lines.length === 1 ? "thing" : "things"}{o.result.grams > 0 && `, ${showWeight(o.result.grams)}`}{o.result.cents > 0 && `, ${showMoney(o.result.cents)}`}{r.listed_at && r.status === "open" && <b>The family finished listing</b>}</span>
              <span className="word">{s.word}</span></Link>
              {st[0] !== "open" && <Act path={`/api/boxes/${r.id}/copy`} to="box">Copy for a new box</Act>}
            </li>); })}</ul></section>); })}
    </>
  );
}
