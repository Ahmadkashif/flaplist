"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { parseWeight } from "@/engine/weight";
import type { Person } from "@/product/book";
import { Field, Form } from "./form";
import { send } from "./send";

type Option = { id: string; name: string };
export const langs: Option[] = [{ id: "en", name: "English" }, { id: "es", name: "Español" }, { id: "tl", name: "Tagalog" }];

function PersonFields({ who, p, abroad }: { who: "sender" | "receiver"; p?: Person; abroad?: boolean }) {
  const f = (key: keyof Person, label: string, more: Record<string, unknown> = {}) => <Field key={key} label={label} name={`${who}.${key}`} defaultValue={p?.[key]} required={false} maxLength={80} autoComplete="off" {...more} />;
  return (
    <fieldset className="person"><legend>{who === "sender" ? "Who is sending" : "Who gets it"}</legend><div className="grid2">
      {f("last", "Last name")}{f("first", "First name")}{f("phone", "Telephone", { type: "tel" })}{f("email", "Email", { type: "email" })}
      {f("address1", "Address", { maxLength: 120 })}{f("address2", "Address, second line", { maxLength: 120 })}{f("city", "City")}{f("state", abroad ? "State or province" : "State")}{f("postal", abroad ? "Postal code" : "ZIP code")}{f("business", "Business name, if any")}
    </div></fieldset>
  );
}
const people = (v: Record<string, string>) => {
  const out: Record<string, Record<string, string>> = { sender: {}, receiver: {} }, rest: Record<string, string> = {};
  for (const [k, x] of Object.entries(v)) { const [a, b] = k.split("."); if (b) out[a][b] = x; else rest[k] = x; }
  return { ...rest, ...out };
};

export function NewBox({ countries }: { countries: Option[] }) {
  return (
    <Form button="Start the box" className="wide" action={async (v) => { const { box } = await send<{ box: { id: string } }>("/api/boxes", people(v)); window.location.assign(`/app/b/${box.id}`); }}>
      <div className="grid2">
        <Pick label="Where is it going?" name="country" options={[...countries, { id: "other", name: "Another country" }]} empty="Pick the country" hint="We know the postal rules for these six." />
        <Pick label="The family's language" name="lang" options={langs} hint="Questions and the list to sign use it." />
        <Pick label="Is it a gift or a sale?" name="kind" options={[{ id: "gift", name: "Gift" }, { id: "sale", name: "Goods sold" }]} />
        <Pick label="Service" name="service" options={[{ id: "priority", name: "Priority Mail International" }, { id: "packet", name: "First-Class small packet, up to 4 lb" }]} />
      </div>
      <Area label="What is in it?" name="text" rows={6} hint="Type it as they say it, in English, Spanish or Tagalog. One thing on each line, or with commas. You can also leave this empty and give the family a link." placeholder={"3 camisetas de algodón para hombre $8\n2 latas de atún $1.50\n1 instant coffee 200 g"} />
      <details className="more"><summary>Add names and addresses now</summary><div className="stack"><PersonFields who="sender" /><PersonFields who="receiver" abroad /></div></details>
    </Form>
  );
}
function Pick({ label, name, options, empty, hint, value }: { label: string; name: string; options: Option[]; empty?: string; hint?: string; value?: string }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} required defaultValue={value ?? (empty ? "" : options[0].id)} aria-describedby={hint ? `${id}-h` : undefined}>{empty && <option value="" disabled>{empty}</option>}{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
function Area({ label, name, hint, ...more }: { label: string; name: string; hint?: string; rows?: number; placeholder?: string; defaultValue?: string; required?: boolean }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><textarea id={id} name={name} maxLength={10000} aria-describedby={hint ? `${id}-h` : undefined} {...more} />{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}

/** Type more things into the box. Used by the store and by the family. */
export function AddThings({ path, family, label, button, hint }: { path: string; family?: boolean; label: string; button: string; hint: string }) {
  const router = useRouter();
  return (
    <Form button={button} className="add" action={async (v, f) => { await send(path, family ? { do: "add", text: v.text } : { text: v.text }); f.reset(); router.refresh(); }}>
      <Area label={label} name="text" rows={3} hint={hint} required />
    </Form>
  );
}
export function PeopleForm({ id, sender, receiver }: { id: string; sender: Person; receiver: Person }) {
  const router = useRouter();
  return <Form button="Save names and addresses" className="wide" action={async (v) => { await send(`/api/boxes/${id}`, people(v), "PATCH"); router.refresh(); return "Saved."; }}><PersonFields who="sender" p={sender} /><PersonFields who="receiver" p={receiver} abroad /></Form>;
}
export function BoxForm({ id, box, countries }: { id: string; box: { country: string; lang: string; kind: string; service: string; weight: string; size: string; if_undelivered: string; note: string }; countries: Option[] }) {
  const router = useRouter();
  return (
    <Form button="Save box details" className="wide" action={async (v) => {
      const { weight, ...rest } = v, grams = weight.trim() ? parseWeight(weight) : null;
      if (weight.trim() && !grams) throw new Error("Write the weight as 12 lb 4 oz or 5.5 kg");
      await send(`/api/boxes/${id}`, { ...rest, box_grams: grams }, "PATCH"); router.refresh(); return "Saved.";
    }}>
      <div className="grid2">
        <Field label="Weight of the packed box" name="weight" defaultValue={box.weight} required={false} maxLength={30} hint="From the scale, such as 12 lb 4 oz." />
        <Field label="Size in inches" name="size" defaultValue={box.size} required={false} maxLength={40} hint="Length, width, height, such as 18 x 14 x 12." />
        <Pick label="Going to" name="country" options={countries} value={box.country} />
        <Pick label="Service" name="service" options={[{ id: "priority", name: "Priority Mail International" }, { id: "packet", name: "First-Class small packet, up to 4 lb" }]} value={box.service} />
        <Pick label="Gift or sale" name="kind" options={[{ id: "gift", name: "Gift" }, { id: "sale", name: "Goods sold" }]} value={box.kind} />
        <Pick label="The family's language" name="lang" options={langs} value={box.lang} />
        <Pick label="If nobody takes it" name="if_undelivered" options={[{ id: "return", name: "Return to sender" }, { id: "abandon", name: "Treat as abandoned" }]} value={box.if_undelivered} />
      </div>
      <Area label="Note for the store" name="note" rows={2} defaultValue={box.note} hint="The family doesn't see it." />
    </Form>
  );
}
export function OriginAll({ id, empty }: { id: string; empty: number }) {
  const router = useRouter();
  return <Form button="Fill them in" className="inline" action={async (v) => { await send(`/api/boxes/${id}/lines`, { origin: v.origin }); router.refresh(); }}><Field label={`${empty} ${empty === 1 ? "thing has" : "things have"} no country yet. Where were they made?`} name="origin" list="origins" maxLength={60} hint="Read it off a tag. You can change any one of them." /></Form>;
}
/** What came of a box that was sent. */
export function Outcome({ id, today, lines }: { id: string; today: string; lines: Option[] }) {
  const [what, setWhat] = useState("delivered"), router = useRouter();
  return (
    <Form button="Save what happened" action={async (_, f) => { const d = new FormData(f); await send(`/api/boxes/${id}`, { status: what, on: d.get("on"), why: d.get("why") ?? "", things: d.getAll("things") }, "PATCH"); router.refresh(); }}>
      <fieldset><legend>What happened?</legend><div className="picks">{[["delivered", "It arrived"], ["held", "Customs held it"], ["returned", "It came back"]].map(([v, t]) => <button type="button" key={v} aria-pressed={what === v} onClick={() => setWhat(v)}>{t}</button>)}</div></fieldset>
      <Field label="Day" name="on" type="date" defaultValue={today} max={today} />
      {what !== "delivered" && <><Area label="What did customs say?" name="why" rows={2} required hint="We show this the next time somebody sends the same thing there." />
        <fieldset><legend>Over which things?</legend>{lines.map((l) => <label key={l.id} className="check"><input type="checkbox" name="things" value={l.id} />{l.name}</label>)}</fieldset></>}
    </Form>
  );
}
export function Paper({ id, kind, children, disabled }: { id: string; kind: string; children: string; disabled?: boolean }) {
  const router = useRouter(), [say, setSay] = useState(""), [url, setUrl] = useState(""), [busy, setBusy] = useState(false);
  return (
    <span className="paper"><button type="button" disabled={disabled || busy} onClick={async () => { setBusy(true); setSay(""); try { setUrl((await send<{ url: string }>(`/api/boxes/${id}/papers`, { kind })).url); router.refresh(); } catch (e) { setSay((e as Error).message); } setBusy(false); }}>{busy ? "Making it" : children}</button>
      {url && <a href={url}>Open it</a>}<span role="alert">{say}</span></span>
  );
}
/** One button that saves and draws the page again. */
export function Act({ path, body, method = "POST", children, primary, to }: { path: string; body?: unknown; method?: string; children: string; primary?: boolean; to?: "box" }) {
  const router = useRouter(), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  return <span className="act"><button type="button" className={primary ? "primary" : undefined} disabled={busy} onClick={async () => { setBusy(true); setError(""); try { const out = await send<{ box?: { id: string } }>(path, body, method); if (to) { window.location.assign(`/app/b/${out.box!.id}`); return; } router.refresh(); } catch (e) { setError((e as Error).message); } setBusy(false); }}>{children}</button><span role="alert">{error}</span></span>;
}
