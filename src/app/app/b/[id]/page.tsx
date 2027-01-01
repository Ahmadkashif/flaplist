import type { Metadata } from "next";
import { Do, ShareLink } from "@/client/account-forms";
import { Act, AddThings, BoxForm, OriginAll, Outcome, Paper, PeopleForm } from "@/client/box-parts";
import { Lines } from "@/client/lines";
import { countries, placeName } from "@/engine/rules";
import { showMoney, showWeight } from "@/engine/weight";
import { closed, nameOf, openParcel, type PaperRow, type ParcelRow } from "@/product/book";
import { askOwner, canDelete } from "@/product/finished";
import { lineViews, removedOf, standing } from "@/product/look";
import { Origins } from "@/product/origins";
import { paperName } from "@/product/papers";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { dayOf, today } from "@/server/zone";

export const metadata: Metadata = { title: "Box" };
export default async function Page({ params }: PageProps<"/app/b/[id]">) {
  const ws = await pageWorkspace(), row = ws.data.get<ParcelRow>("parcel", (await params).id, "That box"), o = openParcel(ws.data, row);
  const s = standing(o), r = o.result, shut = closed(row), lines = lineViews(o), papers = ws.data.list<PaperRow>("paper", { where: { parcel_id: row.id }, desc: true }), gone = removedOf(row), now = today(ws);
  const noOrigin = lines.filter((l) => l.gaps.includes("origin")).length, path = `/api/boxes/${row.id}`, canReady = row.status === "open" && r.ready && !o.missing.length;
  const left = [r.stops > 0 && `${r.stops} can't go. Take ${r.stops === 1 ? "it" : "them"} out, or say why the rule doesn't fit.`, r.open > 0 && `${r.open} still to answer.`, o.missing.length > 0 && `Add ${o.missing.join(", ")}.`].filter(Boolean) as string[];
  return (
    <>
      <div className="head box-head"><span className="tag big">{row.number}</span><div><h1>{row.family || "No name yet"} to {placeName(o.country)}</h1><p>{row.kind === "gift" ? "Gift" : "Goods sold"}, {row.service === "packet" ? "First-Class small packet" : "Priority Mail International"}{row.copied_from && `. Copied from box ${row.copied_from}`}</p></div></div>
      <div className="desk">
        <div className="stack">
          <h2 className="vh">What is in the box</h2>
          {!lines.length && <p className="lead">Nothing is listed yet. Type it below, or give the family the link and let them list it on their phone.</p>}
          <Lines lines={lines} base={path} lang={row.lang} locked={shut} />
          <Origins />
          {!shut && noOrigin > 1 && <OriginAll id={row.id} empty={noOrigin} />}
          {!shut && <AddThings path={`${path}/lines`} label="Add more things" button="Add to the box" hint="English, Spanish or Tagalog. One thing on each line." />}
          {!shut && gone.length > 0 && <details className="more"><summary>{gone.length} taken out</summary><ul className="plainlist">{gone.map((l) => <li key={l.id}><span>{l.said}</span><Act path={`${path}/lines`} body={{ restore: l.id }}>Put it back</Act></li>)}</ul></details>}
        </div>
        <aside className="side" aria-label="Where this box stands">
          <section className={`stand ${s.tone}`}><h2>{s.word}</h2>
            <dl><div><dt>Weight</dt><dd>{r.grams ? showWeight(r.grams) : "0"} <small>of {row.service === "packet" ? 4 : o.country.maxLb} lb</small></dd></div><div><dt>Value</dt><dd>{showMoney(r.cents)}</dd></div></dl>
            {row.status === "open" && lines.length > 0 && left.length > 0 && <ul className="left">{left.map((t) => <li key={t}>{t}</li>)}</ul>}
            {canReady && <p>Read the list back to the sender first. Your name goes on the sheet.</p>}
            {row.status === "open" && lines.length > 0 && <Act path={path} method="PATCH" body={{ status: "ready" }} primary={canReady}>Mark ready</Act>}
            {row.status === "ready" && <><p>Checked by {row.ready_by} on {row.ready_at && dayOf(ws, row.ready_at)}. Any change opens it again.</p><Act path={path} method="PATCH" body={{ status: "sent" }} primary>Mark as sent</Act></>}
            {["delivered", "held", "returned"].includes(row.status) && <p>{row.outcome_on}{row.outcome_note && `. ${row.outcome_note}`}</p>}
            {shut && <Act path={`${path}/copy`} to="box">Copy for a new box</Act>}
          </section>
          {r.box.length > 0 && <section><h2>The whole box</h2>{r.box.map((b) => <div key={b.id} className={`flag ${b.level}`}><p>{b.say.en}{row.lang !== "en" && <small lang={row.lang === "tl" ? "fil" : row.lang}>{b.say[row.lang]}</small>}</p>{b.quote && <details><summary>The official words</summary><blockquote>{b.quote}</blockquote>{b.source && <a href={b.source} target="_blank" rel="noreferrer">Read the source</a>}</details>}</div>)}</section>}
          {row.status === "sent" || shut ? <details className="more" open={row.status === "sent"}><summary>{row.status === "sent" ? "What happened to it?" : "Correct what happened"}</summary><Outcome id={row.id} today={now} lines={lines.map((l) => ({ id: l.id, name: l.description }))} /></details> : null}
          <section><h2>Print</h2><div className="papers"><Paper id={row.id} kind="counter" disabled={row.status === "open"}>Counter sheet</Paper><Paper id={row.id} kind="family" disabled={!lines.length}>List to sign</Paper><Paper id={row.id} kind="invoice" disabled={row.status === "open"}>Courier invoice</Paper>{row.status !== "open" && <a href={`${path}/csv`} download>File for shipping software</a>}</div>
            {row.status === "open" && <p className="quiet">The sheet and invoice open up when the box is ready.</p>}
            {papers.length > 0 && <ul className="plainlist">{papers.map((p) => <li key={p.id}><a href={`/api/files/${p.file_id}`}>{paperName[p.kind]}</a> <small>{dayOf(ws, p.created_at)}, {p.by_name}</small></li>)}</ul>}
          </section>
          {!shut && <section><h2>The family&apos;s phone</h2><p>They list the box in {row.lang === "es" ? "Spanish" : row.lang === "tl" ? "Tagalog" : "English"}. They see only this list, no names or addresses.</p>{row.listed_at && <p><b>They finished on {dayOf(ws, row.listed_at)}.</b></p>}<ShareLink kind="parcel" id={row.id} link={getShare(ws, "parcel", row.id)} /></section>}
        </aside>
      </div>
      {!shut && <section className="under"><details className="more" open={o.missing.length > 0}><summary>Names and addresses</summary><PeopleForm id={row.id} sender={o.sender} receiver={o.receiver} /></details>
        <details className="more"><summary>Weight, size and service</summary><BoxForm id={row.id} countries={Object.values(countries).map((c) => ({ id: c.id, name: c.name }))} box={{ country: row.country, lang: row.lang, kind: row.kind, service: row.service, weight: row.box_grams ? showWeight(row.box_grams) : "", size: row.size, if_undelivered: row.if_undelivered, note: row.note }} /></details></section>}
      {shut && <section className="under"><h2>Who</h2><p>From {nameOf(o.sender)}, {o.sender.address1}, {o.sender.city} {o.sender.state}. To {nameOf(o.receiver)}, {o.receiver.address1}, {o.receiver.city}, {o.country.name}.</p>
        {row.status !== "sent" && <Act path={path} method="PATCH" body={{ status: "sent" }}>Take back what happened</Act>}{row.status === "sent" && <Act path={path} method="PATCH" body={{ status: "ready" }}>{"It wasn't sent yet"}</Act>}</section>}
      {canDelete(ws, row)
        ? <p className="danger"><Do path={path} method="DELETE" then="/app" confirm={`Delete box ${row.number} and its papers?`}>Delete this box</Do></p>
        : <p className="quiet">This box was sent. {askOwner(ws)}</p>}
    </>
  );
}
