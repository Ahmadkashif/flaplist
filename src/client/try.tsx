"use client";
import { useId, useRef, useState } from "react";
import type { CountryId } from "@/engine/rules";
import type { Quick } from "@/product/quick";

/** Type a list and see it checked. The checker loads the first time it is used and runs in the browser. */
export function Try({ countries, start, rows: first }: { countries: { id: string; name: string }[]; start: string; rows: Quick[] }) {
  const id = useId(), [rows, setRows] = useState(first), [text, setText] = useState(start), [to, setTo] = useState("PH"), wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const run = (t: string, c: string) => { clearTimeout(wait.current); wait.current = setTimeout(async () => { const { quick } = await import("@/product/quick"); setRows(quick(t, c as CountryId)); }, 200); };
  return (
    <div className="tryit">
      <div className="slip">
        <label htmlFor={`${id}t`}>What is in the box?</label>
        <textarea id={`${id}t`} rows={7} maxLength={2000} spellCheck={false} value={text} onChange={(e) => { setText(e.target.value); run(e.target.value, to); }} />
        <label htmlFor={`${id}c`}>Going to</label>
        <select id={`${id}c`} value={to} onChange={(e) => { setTo(e.target.value); run(text, e.target.value); }}>{countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <small>Nothing you type here leaves this page.</small>
      </div>
      <div className="read" aria-live="polite">
        {!rows.length && <p>Type one thing on each line.</p>}
        <ol>{rows.map((r, i) => <li key={i} className={r.tone}><span className="dot" aria-hidden="true">{r.tone === "go" ? "✓" : r.tone === "stop" ? "✕" : "?"}</span><div><p><b>{r.quantity > 1 && `${r.quantity} `}{r.description || `“${r.said}”`}</b>{r.code && <span className="code"> {r.code.slice(0, 4)}.{r.code.slice(4)}</span>}</p><p>{r.tone === "stop" && <strong>Can&apos;t go. </strong>}{r.note}</p></div></li>)}</ol>
      </div>
    </div>
  );
}
