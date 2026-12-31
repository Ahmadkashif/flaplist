import type { Metadata } from "next";
import Link from "next/link";
import { countries, mail } from "@/engine/rules";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "Our sources and how we tested them", description: "Where Flaplist's rules and tariff codes come from, how often it was right in our tests, and what it does not know." };
const bars: [string, number, number, number][] = [["Our own list, then the optional index", 1436, 2133, 151], ["The optional index alone", 1420, 2106, 163], ["Plain word search in the official text", 1145, 1742, 208], ["Our own list alone", 309, 337, 1754]], all = 2862;
export default function Page() {
  return (
    <Site>
      <h1>Our sources, and how we tested them</h1>
      <section className="source"><h2>The rules</h2><div className="stack"><p>We read the U.S. Postal Service&apos;s International Mail Manual for each of the six countries, and its general rules for all mail. We wrote each rule in plain words beside the official sentence. Every flag shows both, with a link and the day we read it.</p>
      <ul>{[...Object.values(countries).map((c) => [c.name, c.source, c.checked]), ["General rules on what can't be mailed", mail.source, mail.checked]].map(([n, s, d]) => <li key={n}><a href={s}>{n}</a>, read {d}</li>)}</ul>
      <p>Some official sentences are unclear. Mexico bans &quot;powder of all kinds&quot; and doesn&apos;t say if packaged coffee counts. We don&apos;t decide that for you. We show the sentence and say to check first.</p></div></section>
      <section className="source"><h2>The list of goods</h2><div className="stack"><p>We wrote a list of 248 things families send, each with its words in English, Spanish and Tagalog, a plain description and a six-digit tariff code. The Spanish and Tagalog are our own translations. Native speakers have not checked them yet.</p></div></section>
      <section className="source"><h2>Boxes worked by hand</h2><div className="stack"><p>We worked out 40 boxes by hand, 118 things in all, and then ran them through Flaplist. All 118 got the same answer. The same author wrote the boxes and the program, so this shows that Flaplist follows the rules as we read them. It doesn&apos;t show that we read them right.</p></div></section>
      <section className="source"><h2>Finding a tariff code</h2><div className="stack"><p>The UK publishes a list of everyday words with the tariff heading for each. We kept half of it aside, {all.toLocaleString("en-US")} words, and used it once as a test. How often was the right four-digit heading first?</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Test results"><table><thead><tr><th scope="col">Way of searching</th><th scope="col">Right one first</th><th scope="col">In the first five</th><th scope="col">No answer</th></tr></thead><tbody>{bars.map(([n, a, b, c]) => <tr key={n}><th scope="row">{n}</th><td><span className="barline"><i style={{ width: `${(a / all) * 100}%` }} /></span>{Math.round((a / all) * 100)}%</td><td>{Math.round((b / all) * 100)}%</td><td>{Math.round((c / all) * 100)}%</td></tr>)}</tbody></table></div>
      <p>The test words come from chapters such as clothing, food, tools and toys, and most of them are things no family sends. Our own list gave an answer for 1,108 of them and had the right heading first for 309. It often knew only one word of the phrase, as with a &quot;coffee grinder&quot;. So treat a code as a suggestion, and read the description beside it before you save it.</p></div></section>
      <section className="source"><h2>The optional index</h2><div className="stack"><p>The store that runs Flaplist can download two public lists, the U.S. Census Bureau&apos;s export codes and the UK&apos;s word list. Then the search also finds goods that are not on our own list and shows the official wording beside each code. Without them, Flaplist works the same, and you type the code for anything we don&apos;t know.</p></div></section>
      <section className="source"><h2>Weights</h2><div className="stack"><p>A usual weight is our own estimate and is marked as one. Weigh the thing if it matters.</p></div></section>
      <section className="source"><h2>What a person decides</h2><div className="stack"><p>Flaplist never settles a rule by itself. Someone at the store does, with a reason, and their name stays on it.</p>
      <p>Found a rule we read wrong? <Link href="/contact">Tell us</Link>. We want to know that most.</p></div></section>
    </Site>
  );
}
