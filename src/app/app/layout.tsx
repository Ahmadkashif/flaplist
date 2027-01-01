import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Menu } from "@/client/menu";
import { Logo } from "@/product/logo";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="app-head"><div className="wrap">
        <Link className="mark" href="/app"><Logo /></Link>
        <Menu>
          <Link href="/app">Boxes</Link><Link href="/app/came-back">Came back</Link><Link href="/app/papers">Papers</Link><Link href="/app/files">Files</Link><Link href="/app/history">History</Link><Link href="/app/settings">Store</Link>{!ws.sample && <Link href="/app/account">Account</Link>}
          {!ws.sample && <span className="link"><Do path="/api/auth/sign-out" then="/">Sign out</Do></span>}
        </Menu>
      </div></header>
      {state === "sample" && <div className="bar" role="note"><p>This is a sample store with made-up families. It is deleted after 24 hours. <Link href="/sign-up">Create an account for your own store</Link></p></div>}
      {state === "trial" && billing && <div className="bar" role="note"><p>Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p></div>}
      {state === "ended" && <div className="bar" role="note"><p>Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p></div>}
      <main id="main" tabIndex={-1}><div className="wrap app">{children}</div></main>
    </>
  );
}
