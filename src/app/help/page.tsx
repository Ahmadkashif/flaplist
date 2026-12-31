import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Help", description: "How to list a box, use the family link, settle a stop, and what to do when a box comes back." };
/** A line on the list, taken apart. */
const parts = [["3", "How many"], ["camisetas", "What it is"], ["de algodón", "What it is made of"], ["para hombre", "Who it is for"], ["$8", "Price of one"]];
export default function Page() {
  return (
    <Site>
      <h1>Help</h1>
      <section id="list" className="anatomy"><h2>How do I type a list?</h2>
        <dl>{parts.map(([word, what]) => <div key={what}><dt>{what}</dt><dd>{word}</dd></div>)}</dl>
        <p>One thing on each line, or with commas. English, Spanish and Tagalog can be mixed. Leave out what you don&apos;t know, and Flaplist asks for it.</p></section>
      <div className="questions">
        <section id="wrong"><h2>It read something wrong</h2><p>Open &quot;Correct this line&quot;. Pick another thing from our list, or write your own words with a six-digit code.</p></section>
        <section id="clothes"><h2>Why won&apos;t it take &quot;clothes&quot;?</h2><p>The postal service asks what each thing is, what it is made of and what it is for. A word like clothes, gifts or food can send the box back.</p></section>
        <section id="code"><h2>Where do I find a tariff code?</h2><p>For things on our list it is filled in. For others, use the postal service&apos;s own code finder or the <a href="https://uscensus.prod.3ceonline.com/">Census Bureau&apos;s search</a>. Only the first six digits are needed.</p></section>
        <section id="made"><h2>Who says where it was made?</h2><p>The tag or the bottom of the package. It is the country where the thing was made, not where it was bought.</p></section>
        <section id="rule"><h2>A thing is marked &quot;Can&apos;t go&quot;, but it can</h2><p>Open the official words. If the rule doesn&apos;t fit, choose &quot;This rule doesn&apos;t fit&quot; and say why. Your name and reason stay with the box.</p></section>
        <section id="family"><h2>What does the family see on their phone?</h2><p>Only the list, in their language. They can add things, answer questions and take things out. They don&apos;t see names, addresses, codes or your notes. Switch the link off whenever you like. It closes by itself when you mark the box ready.</p></section>
        <section id="early"><h2>I marked a box ready too early</h2><p>Change anything and it opens again.</p></section>
        <section id="back"><h2>The box came back</h2><p>Open it, choose &quot;It came back&quot;, and write what customs said and over which thing. The next box with that thing for that country will show it.</p></section>
        <section id="owner"><h2>Why can&apos;t I delete this box?</h2><p>It was sent, so only an owner can delete the box or its papers. That stays so if you mark it as not sent. The Workspace page shows who the owners are. An owner can make a second person an owner there, for days away.</p></section>
        <section id="courier"><h2>Can I use it for a courier?</h2><p>Print the courier invoice. We check postal rules only, so ask the courier what they refuse.</p></section>
      </div>
      <p>Something else? <Link href="/contact">Write to us</Link>.</p>
    </Site>
  );
}
