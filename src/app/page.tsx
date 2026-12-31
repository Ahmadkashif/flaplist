import Image from "next/image";
import Link from "next/link";
import { product } from "@config";
import { Do } from "@/client/account-forms";
import { Carton, type Say } from "@/client/carton";
import { Try } from "@/client/try";
import { asks } from "@/engine/asks";
import { countries as rules, placeName } from "@/engine/rules";
import { art } from "@/product/goods-art";
import { quick } from "@/product/quick";
import { Site } from "@/product/shell";

const countries = Object.values(rules).map((c) => ({ id: c.id, name: c.name }));
const things: [string, string, string][] = [["shirts", "Cotton T-shirts", "3 men's cotton t-shirts"], ["coffee", "Instant coffee", "1 instant coffee in plastic 200 g"], ["shampoo", "Shampoo", "1 shampoo"], ["chocolate", "Chocolate bars", "2 chocolate bars"], ["beef", "Canned beef", "1 canned corned beef"], ["honey", "Honey", "1 honey"], ["pills", "Pain pills", "1 ibuprofen"], ["phone", "Used phone", "1 used smartphone"]];
const answers = Object.fromEntries(countries.map((c) => [c.id, things.map(([, , text]): Say => { const q = quick(text, c.id)[0]; return { tone: q.tone, word: q.tone === "go" ? "May go" : q.tone === "stop" ? "Can't go" : "Check first", why: q.tone === "go" ? `The postal rules for ${c.name} don't name it.` : q.note }; })]));
const start = "3 camisetas de algodón para hombre\n1 instant coffee 200 g\n2 tuwalya na koton\nclothes\n1 celular usado\n1 lata de atún";
const phones = [["en", "3 T-shirts", "What are they made of?"], ["es", "3 camisetas", ""], ["tl", "3 kamiseta", ""]] as const;
const [counter] = product.plans;

export default function Home() {
  return (
    <Site wide kraft>
      <section className="open">
        <div className="wrap opening">
          <h1>Know what can go before you tape the box</h1>
          <div className="pitch"><p className="lead">For pack-and-ship stores. The family says what is inside, in English, Spanish or Tagalog. Flaplist writes the customs list and marks what the country refuses.</p>
            <div className="row"><Link className="button primary" href="/sign-up">List a box free</Link><Do path="/api/sample" then="/app">Try it with sample data</Do></div></div>
        </div>
        <div className="wrap"><Carton countries={countries} things={things.map(([id, name]) => ({ id, name, art: art[id] }))} answers={answers} /></div>
      </section>

      <section className="typing"><div className="wrap">
        <div className="intro"><h2>Type it the way they say it</h2><p className="lead">Mix languages. Skip the grammar. Each thing gets its own line, a plain description and a six-digit tariff code. A word like “clothes” gets a question, because customs sends those boxes back.</p></div>
        <Try countries={countries} start={start} rows={quick(start, "PH")} />
      </div></section>

      <section className="hands"><div className="wrap">
        <div className="phones">{phones.map(([g, said]) => { const a = asks.fiber; return (
          <figure key={g} lang={g === "tl" ? "fil" : g}><div className="screen"><p className="said">{said}</p><p><b>{a.say[g]}</b></p><ul>{a.choices.map((c, i) => <li key={c.id} className={i === 0 ? "on" : ""}>{c.say[g]}</li>)}</ul></div></figure>); })}</div>
        <div><h2>Let the family list it while they wait</h2><p>Give them a link. They list the box on their own phone and answer short questions in their language. You see the same answers in English at the counter.</p><p>They see only their list. No addresses, no codes, no notes from the store.</p></div>
      </div></section>

      <section className="paperwork"><div className="wrap">
        <div><h2>Copy it straight down the postal form</h2><p className="lead">The counter sheet follows the numbered blocks of PS Form 2976-R, the postal service&apos;s own customs worksheet. Start at block 1 and don&apos;t jump around.</p>
          <ul><li>A list in the sender&apos;s language, for them to sign</li><li>An invoice, if the box goes by courier</li><li>A file for your shipping software</li></ul></div>
        <Image src="/screens/counter-sheet.webp" alt="A counter sheet for a made-up family: numbered blocks for sender and receiver, then each thing with its code, count, weight and value" width={900} height={1165} sizes="(max-width: 860px) 92vw, 620px" />
      </div></section>

      <section className="back"><div className="wrap">
        <div className="parcel" aria-hidden="true"><span className="stamp">Returned</span><span className="torn">Brooklyn, NY</span></div>
        <div><h2>A box comes back once, not twice</h2><p className="lead">When customs holds a box, write down what they said. The next time anyone sends the same thing to the same country, that note is on the line before you print.</p>
          <blockquote><b>Box 2 was sent back over this.</b> Blender was wrapped in a towel, not in the maker&apos;s box.<footer>From the sample store. The family is made up.</footer></blockquote></div>
      </div></section>

      <section className="closing"><div className="wrap">
        <div className="lid"><h2>${counter.monthly} a month for {counter.limits.boxes} boxes</h2><p>Start with {product.trial.limits.boxes} boxes a month, free for {product.trialDays} days. No card.</p><div className="row"><Link className="button primary" href="/sign-up">List a box free</Link><Link href="/pricing">See both plans</Link></div></div>
        <p className="where">We know the postal rules for {countries.slice(0, -1).map((c) => placeName(c)).join(", ")} and {countries.at(-1)!.name}. <Link href="/countries">Read what each one refuses</Link>, with the official words.</p>
      </div></section>
    </Site>
  );
}
