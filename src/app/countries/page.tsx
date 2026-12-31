import type { Metadata } from "next";
import Link from "next/link";
import { countries, type Country, mail, type Rule } from "@/engine/rules";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "What each country refuses", description: "What the Philippines, Mexico, Guatemala, the Dominican Republic, Jamaica and Ghana refuse by US mail, in plain words with the official text." };
const word = { stop: "Can't go", need: "Needs a paper", ask: "Check first", limit: "Has a limit" }, order = ["stop", "need", "limit", "ask"];
/** Bans few families meet stay in the checker and off this page. */
const quiet = (r: Rule) => !!r.tags?.some((t) => t === "lottery" || t === "gambling");
const Rules = ({ rules, source }: { rules: Rule[]; source: string }) => (
  <ul className="rules">{rules.filter((r) => !quiet(r)).sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)).map((r) => <li key={r.id} className={r.level}><b className="word">{word[r.level]}</b><div><p>{r.say.en}</p><details><summary>The official words</summary><blockquote>{r.quote}</blockquote><a href={r.source ?? source}>Read it at the postal service</a></details></div></li>)}</ul>
);
const Card = ({ c }: { c: Country }) => (
  <section id={c.id} className="land"><div className="wrap"><header><h2>{c.name}</h2><p>Up to <b>{c.maxLb} lb</b> by Priority Mail International</p><p>We read <a href={c.source}>the postal service&apos;s page</a> on {c.checked}.</p>{c.contact && <p>{c.contact.say.en}</p>}{c.values?.map((v) => <p key={v.over}>{v.say.en}</p>)}{c.notes.map((n) => <p key={n.quote}>{n.say.en}</p>)}</header><Rules rules={c.rules} source={c.source} /></div></section>
);
export default function Page() {
  const all = Object.values(countries);
  return (
    <Site wide kraft>
      <section className="lands"><div className="wrap"><h1>What each country refuses</h1><p className="lead">These are the lists the U.S. Postal Service publishes for each country. A country&apos;s own customs office can refuse more. This page leaves out a few bans that families seldom meet. The box check covers them, and each country links to the full list.</p><nav aria-label="Countries"><ul>{all.map((c) => <li key={c.id}><a href={`#${c.id}`}>{c.name}</a></li>)}<li><a href="#any">Any country</a></li></ul></nav></div></section>
      {all.map((c) => <Card key={c.id} c={c} />)}
      <section id="any" className="land"><div className="wrap"><header><h2>Any country</h2><p>These hold for all mail that leaves the United States. We read them on {mail.checked}.</p></header><Rules rules={mail.rules} source={mail.source} /></div></section>
      <section className="land"><div className="wrap"><header><h2>Going somewhere else?</h2></header><div className="stack"><p>We don&apos;t guess. Ask at the post office for that country&apos;s list, and <Link href="/contact">tell us which country</Link> your families send to most.</p></div></div></section>
    </Site>
  );
}
