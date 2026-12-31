import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/client/contact";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Contact", description: "Write to Flaplist with a question, or tell us about a rule we read wrong." };
export default function Page() {
  return (
    <Site><div className="letter"><div className="stack"><h1>Write to us</h1><p className="lead">A question, a country we should add, or a rule we read wrong.</p><ContactForm /></div>
      <aside className="slip"><h2>If a rule looks wrong</h2><p>We want to know that most. Tell us:</p>
        <dl><div><dt>Country</dt><dd>Where the box was going</dd></div><div><dt>Thing</dt><dd>What it was, and what it was made of</dd></div><div><dt>What we said</dt><dd>May go, check first or can&apos;t go</dd></div><div><dt>What happened</dt><dd>What the post office or customs said, in their words</dd></div><div><dt>When</dt><dd>The month is enough</dd></div></dl>
        <p>Please leave out names, addresses and customs form numbers. How to use Flaplist is in <Link href="/help">Help</Link>.</p></aside></div></Site>
  );
}
