// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Flaplist." };
export default function Page() {
  return (
    <Site text><h1>Terms</h1>
      <h2>What Flaplist is</h2><p>A tool that helps a store write a customs list and compares it with published postal rules. It is not a customs broker, not part of the postal service and not a customs form.</p>
      <h2>Who declares</h2><p>The sender signs the declaration and is responsible for what it says. The store reads it back to them first. A customs officer decides if a box may enter.</p>
      <h2>What you check</h2><p>Descriptions, codes and usual weights are suggestions. Compare them with the thing in front of you. Rules change. The date we last read each rule is beside it.</p>
      <h2>Your data</h2><p>It stays yours. Write down only what the box needs, and tell the families you keep it. You can download or delete it at any time.</p>
      <h2>Paying and stopping</h2><p>Plans are paid monthly in advance. You can stop on any day, and the plan ends with the month you paid for.</p>
      <h2>Fair use</h2><p>Don&apos;t try to break in, overload the service, or write a list you know is false.</p>
      <h2>Our responsibility</h2><p>This part needs our lawyer&apos;s wording before launch.</p></Site>
  );
}
