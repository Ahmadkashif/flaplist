"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { langs } from "./box-parts";
import { send } from "./send";

function useMove(path: string) {
  const router = useRouter(), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  return { error, busy, go: async (move: Record<string, unknown>) => { setBusy(true); setError(""); try { await send(path, move); router.refresh(); } catch (e) { setError((e as Error).message); } setBusy(false); } };
}
export function FamilyLang({ path, lang, label, locked }: { path: string; lang: string; label: string; locked: boolean }) {
  const { error, busy, go } = useMove(path);
  if (locked) return null;
  return <div className="langs" role="group" aria-label={label}>{langs.map((l) => <button type="button" key={l.id} lang={l.id === "tl" ? "fil" : l.id} aria-pressed={l.id === lang} disabled={busy} onClick={() => go({ do: "lang", lang: l.id })}>{l.name}</button>)}<span role="alert">{error}</span></div>;
}
export function FamilyDone({ path, done, left, words }: { path: string; done: boolean; left: number; words: { done: string; thanks: string; left: string; true: string } }) {
  const { error, busy, go } = useMove(path);
  return <div className="stack donebox">{done ? <p role="status"><b>{words.thanks}</b></p> : <>{left > 0 && <p>{left} {words.left}</p>}<p>{words.true}</p><button type="button" className="primary" disabled={busy} onClick={() => go({ do: "done" })}>{words.done}</button></>}<span role="alert">{error}</span></div>;
}
export function FamilyBack({ path, line, children }: { path: string; line: string; children: string }) {
  const { error, busy, go } = useMove(path);
  return <span><button type="button" disabled={busy} onClick={() => go({ do: "restore", line })}>{children}</button><span role="alert">{error}</span></span>;
}
