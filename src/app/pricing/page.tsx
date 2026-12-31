import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Site } from "@/product/shell";

const [counter, busy] = product.plans, t = product.trial;
export const metadata: Metadata = { title: "Pricing", description: `$${counter.monthly} a month for ${counter.limits.boxes} boxes, $${busy.monthly} for ${busy.limits.boxes.toLocaleString("en-US")}. Free for ${product.trialDays} days, no card.` };
const boxes = [
  { size: "s", name: `Free for ${product.trialDays} days`, price: "$0", per: "no card", l: t.limits, go: "List a box free" },
  { size: "m", name: counter.name, price: `$${counter.monthly}`, per: "a month", l: counter.limits, go: "Start with a free month" },
  { size: "l", name: busy.name, price: `$${busy.monthly}`, per: "a month", l: busy.limits, go: "Start with a free month" },
];
export default function Page() {
  return (
    <Site wide kraft>
      <section className="prices"><div className="wrap"><h1>Pick the box that fits your counter</h1>
        <ul>{boxes.map((b) => <li key={b.size} className={b.size}><div className="crate"><h2>{b.name}</h2><p className="price"><b>{b.price}</b> {b.per}</p><p className="holds">{b.l.boxes.toLocaleString("en-US")} boxes a month</p><p>{b.l.members} people, {b.l.storageMb >= 1000 ? `${b.l.storageMb / 1000} GB` : `${b.l.storageMb} MB`} of papers</p><Link className={`button${b.size === "m" ? " primary" : ""}`} href="/sign-up">{b.go}</Link></div></li>)}</ul></div></section>
      <section className="every"><div className="wrap"><div><h2>In all three</h2><p className="lead">All six countries, all three languages, the family link, every paper, and the notes on what came back. A box counts once, on the day you start it. Copying last month&apos;s box starts a new one.</p></div>
        <div><h2>Don&apos;t buy it if</h2><ul><li>You send fewer than ten boxes a month to these countries. The postal service&apos;s own site also gives codes, one item at a time, for free.</li><li>Your families send somewhere we don&apos;t cover. <Link href="/countries">Check the six countries</Link>.</li><li>You need shipping labels or a till. We make neither.</li></ul></div></div></section>
      <section className="every faint"><div className="wrap"><div><h2>Stopping</h2><p>You can stop on any day. The plan ends with the month you paid for. Your boxes stay readable, and you can download them all.</p></div><div><h2>More than {busy.limits.boxes.toLocaleString("en-US")} boxes?</h2><p><Link href="/contact">Write to us</Link> with the number and the countries.</p></div></div></section>
    </Site>
  );
}
