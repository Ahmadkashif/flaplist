// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Privacy", description: "What Flaplist keeps, why, and how to download or delete it." };
export default function Page() {
  return (
    <Site text><h1>Privacy</h1>
      <h2>What we keep</h2><p>For store staff: name, email and a scrambled form of the password. For each box: the sender&apos;s and receiver&apos;s names, addresses, phones and emails, what is in the box, the papers you print and what came of it. A log of who changed what. The network address and browser type of each sign-in.</p>
      <h2>What we do with it</h2><p>We use it to run Flaplist for the store, and for nothing else. We don&apos;t sell it, show ads or train models on it. Lists are read by our own program on our own server and are not sent to an outside AI service.</p>
      <h2>Who else sees it</h2><p>People the store invites. Anyone with a box&apos;s link sees that box&apos;s list, but no names or addresses. If the store pays, Stripe handles the card and we never see the number. Our email provider sends account messages. Our hosting company stores the data.</p>
      <h2>Families</h2><p>The store decides what to write down and answers your questions about it. Ask the store to correct or delete a box. You can also <Link href="/contact">write to us</Link>.</p>
      <h2>How long</h2><p>Until the store deletes it. Sample stores go after 24 hours. Deleting a store deletes its boxes, papers and history at once. Copies in backups go when those backups expire.</p>
      <h2>Your choices</h2><p>Download everything from the Store page. Download or delete your own account from the Account page.</p>
      <h2>Cookies</h2><p>One cookie keeps you signed in. There are no tracking cookies.</p></Site>
  );
}
