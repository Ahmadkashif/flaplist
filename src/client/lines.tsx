"use client";
import { useRouter } from "next/navigation";
import { createContext, type FormEvent, type ReactNode, useContext, useId, useRef, useState, useTransition } from "react";
import type { AskView, FlagView, LineView } from "@/product/look";
import { parseMoney, parseWeight } from "@/engine/weight";
import { send } from "./send";

type Change = Record<string, unknown>;
type Talk = { /** The language of the buttons: English for the store, the family's own on their phone. */ ui: "en" | "es" | "tl"; save: (line: string, change: Change) => Promise<void>; remove: (line: string) => Promise<void>; lang: "en" | "es" | "tl"; family: boolean; locked: boolean };
const Ctx = createContext<Talk>(null!);

const words = {
  many: { en: "How many", es: "Cuántos", tl: "Ilan" }, value: { en: "Value of one", es: "Valor de uno", tl: "Halaga ng isa" }, made: { en: "Made in", es: "Hecho en", tl: "Gawa sa" }, weight: { en: "Weight of one", es: "Peso de uno", tl: "Timbang ng isa" },
  out: { en: "Take out", es: "Sacar", tl: "Alisin" }, yes: { en: "Yes, that's it", es: "Sí, es eso", tl: "Oo, iyan nga" }, isIt: { en: "Is this", es: "¿Es esto", tl: "Ito ba ay" }, other: { en: "Something else", es: "Es otra cosa", tl: "Iba ito" },
  stop: { en: "Can't go", es: "No puede ir", tl: "Bawal ipadala" }, need: { en: "Needs a paper", es: "Necesita un permiso", tl: "Kailangan ng papel" }, ask: { en: "Check this", es: "Revise esto", tl: "Tingnan ito" }, limit: { en: "Over the limit", es: "Pasa el límite", tl: "Lampas sa limit" },
  vague: { en: "That word is too wide for customs. Say the thing itself, such as \"bath towel\" or \"canned tuna\".", es: "Esa palabra es muy general para la aduana. Diga la cosa misma, como \"toalla de baño\" o \"atún en lata\".", tl: "Masyadong malawak ang salitang iyan para sa customs. Sabihin ang mismong gamit, tulad ng \"tuwalya\" o \"de-latang tuna\"." },
  unknown: { en: "We don't know this one. Say it another way, or the store will write it.", es: "No conocemos esta cosa. Dígalo de otra forma, o la tienda lo escribe.", tl: "Hindi namin ito kilala. Sabihin sa ibang paraan, o isusulat ito ng tindahan." },
  store: { en: "The store will tell you what to do.", es: "La tienda le dirá qué hacer.", tl: "Sasabihin ng tindahan kung ano ang gagawin." },
  bad: { en: "Write a price such as 12.50", es: "Escriba un precio, como 12.50", tl: "Isulat ang presyo, tulad ng 12.50" },
  go: { en: "May go", es: "Puede ir", tl: "Puwedeng ipadala" }, finish: { en: "To finish", es: "Falta algo", tl: "May kulang pa" },
  number: { en: "Give a whole number", es: "Escriba un número entero", tl: "Isulat ang buong bilang" },
  change: { en: "Change an answer", es: "Cambiar una respuesta", tl: "Palitan ang sagot" }, say: { en: "Say it again", es: "Dígalo otra vez", tl: "Ulitin" }, save: { en: "Save", es: "Guardar", tl: "I-save" },
};
export type Words = keyof typeof words;

/** Keeps every line in step with the server: save, then draw the page again from what was saved. */
export function Lines({ lines, base, lang, family = false, locked = false, children }: { lines: LineView[]; base: string; lang: Talk["lang"]; family?: boolean; locked?: boolean; children?: ReactNode }) {
  const router = useRouter(), [error, setError] = useState(""), [busy, start] = useTransition();
  const run = async (go: () => Promise<unknown>) => { setError(""); try { await go(); start(() => router.refresh()); } catch (e) { setError((e as Error).message); throw e; } };
  const talk: Talk = {
    lang, ui: family ? lang : "en", family, locked,
    save: (line, change) => run(() => (family ? send(base, { do: "change", line, change }) : send(`${base}/lines/${line}`, change, "PATCH"))),
    remove: (line) => run(() => (family ? send(base, { do: "remove", line }) : send(`${base}/lines/${line}`, undefined, "DELETE"))),
  };
  return (
    <Ctx value={talk}>
      <p role="alert" className="oops">{error}</p>
      <ol className="lines" aria-busy={busy}>{lines.map((l) => <Row key={l.id} l={l} />)}</ol>
      {children}
    </Ctx>
  );
}

function Row({ l }: { l: LineView }) {
  const { ui, family, locked, save, remove } = useContext(Ctx), [open, setOpen] = useState(false);
  const tone = l.answer === "stop" ? "stop" : l.done ? "go" : "needs", label = words[l.answer === "stop" ? "stop" : l.done ? "go" : "finish"][ui];
  const heading = family ? l.name || l.said : l.description;
  return (
    <li className={`line ${tone}`} id={`l-${l.id}`} aria-label={`${l.said}: ${label}`}>
      <div className="line-top">
        <span className="dot" aria-hidden="true">{tone === "go" ? "✓" : tone === "stop" ? "✕" : "?"}</span>
        <div className="line-name"><h3>{heading}</h3>{heading.toLowerCase() !== l.said.toLowerCase() && <p className="quiet">“{l.said}”</p>}</div>
        {!family && <p className="code">{l.code ? <><b>{l.code.slice(0, 4)}.{l.code.slice(4)}</b>{l.codeText && <small>{l.codeText}</small>}{l.codeText === null && <small className="warn">Not in this year&apos;s official list</small>}</> : <span className="quiet">No code yet</span>}</p>}
      </div>
      <div className="cells">
        <Cell label={words.many[ui]} value={String(l.quantity)} narrow mode="numeric" save={(v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1) throw new Error(words.number[ui]); return save(l.id, { quantity: n }); }} />
        {!family && <Cell label={words.weight.en} value={l.weight} note={l.usual ? "our usual figure" : undefined} missing={l.gaps.includes("weight")} save={(v) => { const g = parseWeight(v); if (!g) throw new Error("Write a weight such as 1 lb 4 oz or 500 g"); return save(l.id, { grams: g }); }} />}
        <Cell label={words.value[ui]} value={l.value} missing={l.gaps.includes("value")} mode="decimal" save={(v) => { const c = parseMoney(v); if (c === null || c <= 0) throw new Error(words.bad[ui]); return save(l.id, { cents: c }); }} />
        <Cell label={words.made[ui]} value={l.origin} missing={l.gaps.includes("origin")} list="origins" save={(v) => save(l.id, { origin: v })} />
      </div>
      {!locked && <div className="todo">
        {l.unsure && l.name && <div className="ask"><p>{words.isIt[ui]} {family ? l.name : l.english}?</p><div className="picks"><button type="button" onClick={() => save(l.id, { sure: true }).catch(() => {})}>{words.yes[ui]}</button>{l.guesses.map((g) => <button type="button" key={g.id} onClick={() => save(l.id, { good: g.id }).catch(() => {})}>{family ? g.own : g.name}</button>)}{!family && <button type="button" onClick={() => setOpen(true)}>{words.other[ui]}</button>}</div></div>}
        {l.asks.map((a) => <Question key={a.id} a={a} l={l} />)}
        {(l.gaps.includes("what") || l.vague) && <div className="ask"><p>{l.vague ? words.vague[ui] : words.unknown[ui]}</p>{family ? <Again l={l} /> : <Finder l={l} />}</div>}
        {l.flags.map((f) => <Flag key={f.rule} f={f} l={l} />)}
        {l.trouble.map((t) => <p key={`${t.box}${t.on}`} className="flag stop"><b>Box {t.box} was {t.how === "held" ? "held" : "sent back"} over this on {t.on}.</b> {!family && t.why}</p>)}
        <div className="line-end">
          {(l.answered.length > 0 || !family) && <button type="button" className="plain" aria-expanded={open} onClick={() => setOpen(!open)}>{family ? words.change[ui] : "Correct this line"}</button>}
          <button type="button" className="plain" onClick={() => remove(l.id).catch(() => {})} aria-label={`${words.out[ui]}: ${l.said}`}>{words.out[ui]}</button>
        </div>
        {open && <div className="fix">{l.answered.map((a) => <Question key={a.id} a={a} l={l} />)}{!family && <Finder l={l} full />}</div>}
      </div>}
      {locked && l.flags.map((f) => <Flag key={f.rule} f={f} l={l} />)}
    </li>
  );
}

/** One small field that saves itself when you leave it or press Enter. */
function Cell({ label, value, save, note, missing, narrow, mode, list }: { label: string; value: string; save: (v: string) => Promise<void> | void; note?: string; missing?: boolean; narrow?: boolean; mode?: "numeric" | "decimal"; list?: string }) {
  const { locked } = useContext(Ctx), id = useId(), [error, setError] = useState(""), was = useRef(value);
  if (locked) return <p className="cell"><small>{label}</small><b>{value}</b></p>;
  const leave = async (el: HTMLInputElement) => {
    const v = el.value.trim();
    if (v === was.current || (!v && !was.current)) { setError(""); return; }
    try { await save(v); was.current = v; setError(""); } catch (e) { setError((e as Error).message); }
  };
  return (
    <p className={`cell${missing ? " missing" : ""}${narrow ? " narrow" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input key={value} id={id} defaultValue={value} inputMode={mode} list={list} maxLength={60} autoComplete="off" aria-invalid={!!error} aria-describedby={error || note ? `${id}-n` : undefined} onBlur={(e) => leave(e.currentTarget)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void leave(e.currentTarget); } }} />
      {(error || note) && <small id={`${id}-n`} className={error ? "warn" : ""}>{error || note}</small>}
    </p>
  );
}
function Question({ a, l }: { a: AskView; l: LineView }) {
  const { save, lang, family } = useContext(Ctx), own = lang === "tl" ? "fil" : lang;
  // The store reads English and can say the family's words aloud. The family reads only its own language.
  const both = (en: string, mine: string) => (family ? mine : <>{en}{lang !== "en" && mine !== en && <small lang={own}>{mine}</small>}</>);
  return (
    <div className="ask" role="group" aria-label={`${family ? a.own : a.en} ${l.said}`}>
      <p>{both(a.en, a.own)}</p>
      <div className="picks">{a.choices.map((c) => <button type="button" key={c.id} aria-pressed={l.given[a.id] === c.id} onClick={() => save(l.id, { answers: { [a.id]: c.id } }).catch(() => {})}>{both(c.en, c.own)}</button>)}</div>
    </div>
  );
}
function Flag({ f, l }: { f: FlagView; l: LineView }) {
  const { family, lang, save, locked, remove } = useContext(Ctx), [how, setHow] = useState(""), id = useId();
  if (f.settled) return family ? null : <p className="flag done"><b>{f.settled.how === "paper" ? "Paper in hand" : f.settled.how === "told" ? "Checked and accepted" : "Rule doesn't fit"}</b> {f.settled.why}. {f.settled.by}, {f.settled.on}. <small>{f.en}</small> {!locked && <button type="button" className="plain" onClick={() => save(l.id, { unsettle: f.rule }).catch(() => {})}>Decide again</button>}</p>;
  if (family) return <p className={`flag ${f.level}`}><b>{words[f.level][lang]}.</b> {f.own} {f.level !== "stop" && words.store[lang]}</p>;
  const ways: [string, string][] = f.level === "stop" ? [["not-this", "This rule doesn't fit"]] : f.level === "need" ? [["paper", "We have the paper"], ["not-this", "This rule doesn't fit"]] : [["told", "Checked, it can go"], ["not-this", "This rule doesn't fit"]];
  return (
    <div className={`flag ${f.level}`}>
      <p><b>{words[f.level].en}.</b> {f.en}{lang !== "en" && <small lang={lang === "tl" ? "fil" : lang}>{f.own}</small>}</p>
      <details><summary>The official words</summary><blockquote>{f.quote}</blockquote><a href={f.source} target="_blank" rel="noreferrer">Read it at the postal service</a> <small>Checked {f.checked}</small></details>
      <div className="picks">{f.level === "stop" && <button type="button" onClick={() => remove(l.id).catch(() => {})}>Take it out</button>}{ways.map(([w, t]) => <button type="button" key={w} aria-expanded={how === w} onClick={() => setHow(how === w ? "" : w)}>{t}</button>)}</div>
      {how && <form className="why" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void save(l.id, { settle: { rule: f.rule, how, why: String(new FormData(e.currentTarget).get("why")) } }).catch(() => {}); }}>
        <label htmlFor={id}>{how === "paper" ? "Which paper, and its number" : how === "told" ? "What you saw" : "Why it doesn't fit"}</label>
        <div className="row"><input id={id} name="why" required minLength={3} maxLength={300} autoFocus /><button type="submit">Save with my name</button></div>
      </form>}
    </div>
  );
}
function Again({ l }: { l: LineView }) {
  const { save, lang } = useContext(Ctx), id = useId(), [found, setFound] = useState<{ id: string; name: string }[] | null>(null);
  return (
    <form className="why" onSubmit={async (e) => {
      e.preventDefault();
      const q = String(new FormData(e.currentTarget).get("q")), { match, goodOf } = await import("@/engine/list"), m = match(q);
      setFound([m.id, ...m.others].flatMap((g) => (g ? [{ id: g, name: goodOf(g)!.name[lang] }] : [])));
    }}>
      <label htmlFor={id}>{words.say[lang]}</label>
      <div className="row"><input id={id} name="q" required minLength={2} maxLength={80} /><button type="submit">OK</button></div>
      {found && <div className="picks" role="status">{found.length ? found.map((g) => <button type="button" key={g.id} onClick={() => save(l.id, { good: g.id }).catch(() => {})}>{g.name}</button>) : <p>{words.unknown[lang]}</p>}</div>}
    </form>
  );
}
type Found = { goods: { id: string; name: string; es: string; tl: string; code: string }[]; codes: { code: string; name: string }[] | null };
/** Find the thing in our list, or write it in your own words with its code. */
function Finder({ l, full }: { l: LineView; full?: boolean }) {
  const { save, lang } = useContext(Ctx), id = useId(), [found, setFound] = useState<Found | null>(null), [code, setCode] = useState(l.code), wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const look = (q: string) => { clearTimeout(wait.current); if (q.trim().length < 2) return setFound(null); wait.current = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.json() as Promise<Found>).then((f) => f.goods && setFound(f)).catch(() => {}), 250); };
  return (
    <div className="finder">
      <div className="why"><label htmlFor={`${id}q`}>{full ? "It is something else" : "Find it in our list"}</label><input id={`${id}q`} type="search" autoComplete="off" placeholder="towel, toalla, tuwalya" onChange={(e) => look(e.target.value)} />
        {found && <div role="status" className="picks">{found.goods.map((g) => <button type="button" key={g.id} onClick={() => save(l.id, { good: g.id }).catch(() => {})}>{g.name}{lang !== "en" && <small>{g[lang]}</small>}</button>)}{!found.goods.length && <p>Nothing in our list. Write it below.</p>}</div>}
        {found?.codes && found.codes.length > 0 && <ul className="codes">{found.codes.map((c) => <li key={c.code}><button type="button" className="plain" onClick={() => setCode(c.code)}>{c.code.slice(0, 4)}.{c.code.slice(4)}</button> <small>{c.name.toLowerCase()}</small></li>)}</ul>}
      </div>
      <form className="why" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)); void save(l.id, { text: v.text, code: v.code }).catch(() => {}); }}>
        <div className="own"><p><label htmlFor={`${id}t`}>Your own words, in English</label><input id={`${id}t`} name="text" defaultValue={l.own ? l.description : ""} minLength={3} maxLength={200} placeholder="Men's cotton work gloves" /></p><p><label htmlFor={`${id}c`}>Tariff code, six digits</label><input id={`${id}c`} name="code" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} /></p></div>
        <button type="submit">Save these words</button>
      </form>
    </div>
  );
}
