import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "How it works", description: "One box, from the family's words to the counter sheet: list it, answer what is missing, settle what can't go, print, and remember what came back." };
const steps: [string, string, string, string, number, number][] = [
  ["Write down what they say", "Pick the country. Type the list in English, Spanish or Tagalog, or hand over a link and let the family do it on their phone. A thing we don't know stays on the list for you to write yourself.", "list.webp", "Six things typed in Tagalog and English, each on its own line in Flaplist", 1240, 760],
  ["Answer only what is missing", "Cotton or polyester? New or used? Each question is one tap, in the family's language and yours. Weight starts at our usual figure for that thing, and says so.", "ask.webp", "A line for T-shirts with the questions who it is for and what it is made of", 1240, 733],
  ["Settle what can't go", "Red means the postal service or the country bans it. Open the official words and show the sender. Take it out, or write why the rule doesn't fit. Your name stays with that decision.", "stop.webp", "A shampoo line marked can't go to the Philippines, with the official words open", 1240, 813],
  ["Read it back, then print", "The box is ready when each line has a plain description, a code, a count, a weight, a value and a country of origin. Print the counter sheet and the list to sign.", "ready.webp", "A ready box to Guatemala with its weight, value and papers", 1240, 700],
  ["Write down what came of it", "Did it arrive, get held or come back? Say over which thing. The next box with that thing for that country shows your note.", "back.webp", "The list of things customs held or sent back, by country", 1240, 585],
];
export default function Page() {
  return (
    <Site wide kraft>
      <section className="lands"><div className="wrap"><h1>One box, start to finish</h1><p className="lead">These pictures come from the sample store. The families are made up. Everything else is the real thing, and you can open it now.</p><p><Do path="/api/sample" then="/app">Open the sample store</Do></p></div></section>
      <section className="tape"><div className="wrap"><ol>{steps.map(([title, text, src, alt, w, h]) => <li key={src}><div><h2>{title}</h2><p>{text}</p></div><Image src={`/screens/${src}`} alt={alt} width={w} height={h} sizes="(max-width: 860px) 92vw, 700px" /></li>)}</ol></div></section>
      <section className="limits"><div className="wrap"><h2>What it doesn&apos;t do</h2><dl>
        <div><dt>It doesn&apos;t print the postal label</dt><dd>That form needs the postal service&apos;s barcode. We print the sheet you copy from.</dd></div>
        <div><dt>It doesn&apos;t work out duty</dt><dd>The six countries set their own rates, and we found no official table we could use.</dd></div>
        <div><dt>It doesn&apos;t promise a box will pass</dt><dd>The sender signs. A customs officer decides.</dd></div>
        <div><dt>It doesn&apos;t check courier rules</dt><dd>The invoice works for a courier, but ask them what they refuse.</dd></div>
      </dl><p><Link className="button primary" href="/sign-up">List a box free</Link></p></div></section>
    </Site>
  );
}
