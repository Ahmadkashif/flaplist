import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import type { PaperRow, ParcelRow } from "@/product/book";
import { countries } from "@/engine/rules";
import { canDelete } from "@/product/finished";
import { paperName } from "@/product/papers";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "Papers" };
export default async function Page() {
  const ws = await pageWorkspace(), papers = ws.data.list<PaperRow>("paper", { desc: true }), boxes = new Map(ws.data.list<ParcelRow>("parcel").map((b) => [b.id, b]));
  return (
    <><h1>Papers</h1><p>Each paper stays as it was on the day it was made.</p>
      {!papers.length && <p>No papers yet. Open a box and print its counter sheet. <Link href="/app">See the boxes</Link></p>}
      <ul className="plainlist">{papers.map((p) => { const b = boxes.get(p.parcel_id); return <li key={p.id}><span><a href={`/api/files/${p.file_id}`}>{paperName[p.kind]}, box {p.number}</a> <small>{b && `${b.family} to ${countries[b.country].name}, `}{dayOf(ws, p.created_at)}, {p.by_name}</small></span>{b && canDelete(ws, b) && <Do path={`/api/papers/${p.id}`} method="DELETE" confirm={`Delete the ${paperName[p.kind].toLowerCase()} of box ${p.number}?`}>Delete</Do>}</li>; })}</ul></>
  );
}
