import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import type { PaperRow } from "@/product/book";
import { Do, UploadForm } from "@/client/account-forms";
import { listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Files" };

export default async function Page() {
  const ws = await pageWorkspace();
  const files = listFiles(ws.id);
  // A paper is deleted on the Papers page, so that nothing there points at a missing file.
  const used = new Map(ws.data.list<PaperRow>("paper", { limit: 1e6 }).map((x) => [x.file_id, x.parcel_id]));
  return (
    <>
      <h1>Files</h1><p>Every paper you print is kept here. You can add permits, receipts and letters too.</p>
      <UploadForm accept={product.uploads.types.join(",")} />
      {files.length === 0 && <p>No files yet. Files can be up to {product.uploads.maxMb} MB.</p>}
      <ul className="plainlist">{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a>{used.has(f.id) ? <Link href={`/app/b/${used.get(f.id)}`}>Open box<span className="vh"> for {f.name}</span></Link> : <span className="link"><Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do></span>}</li>)}</ul>
    </>
  );
}
