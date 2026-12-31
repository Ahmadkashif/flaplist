"use client";
import { type ReactNode, useState } from "react";

export type Thing = { id: string; name: string; art: ReactNode };
export type Say = { tone: "go" | "ask" | "stop"; word: string; why: string };
/** Tap a country and the stickers in the box change. Every answer was worked out by the checker on the server. */
export function Carton({ countries, things, answers }: { countries: { id: string; name: string }[]; things: Thing[]; answers: Record<string, Say[]> }) {
  const [to, setTo] = useState(countries[0].id), [at, setAt] = useState(2), now = answers[to], pick = now[at], stops = now.filter((a) => a.tone === "stop").length, open = now.filter((a) => a.tone === "ask").length;
  return (
    <div className="carton">
      <ul className="inside">{things.map((t, i) => { const a = now[i]; return (
        <li key={t.id} className={`thing ${a.tone} t-${t.id}`}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
          {t.art}<span className="sticker" key={to} aria-hidden="true">{a.tone === "go" ? "✓" : a.tone === "stop" ? "✕" : "?"}</span>
          <span className="name"><b>{t.name}</b> <span>{a.word}</span></span></button></li>); })}</ul>
      <div className="shipto">
        <fieldset><legend>Ship this box to</legend><div className="places">{countries.map((c) => <label key={c.id}><input type="radio" name="place" value={c.id} checked={c.id === to} onChange={() => setTo(c.id)} /><span>{c.name}</span></label>)}</div></fieldset>
        <div role="status"><p className="count">{stops} can&apos;t go{open ? `, ${open} to check` : ""}</p>
          <p className={`because ${pick.tone}`}><b>{things[at].name}.</b> {pick.why}</p></div>
      </div>
    </div>
  );
}
