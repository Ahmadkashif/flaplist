import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import { Logo } from "./logo";

export const pages = [["/how-it-works", "How it works"], ["/countries", "Country rules"], ["/pricing", "Pricing"], ["/help", "Help"]] as const;
export function SiteHead({ quiet, kraft }: { quiet?: boolean; kraft?: boolean }) {
  return (
    <header className={`site-head${kraft ? " kraft" : ""}`}><div className="wrap">
      <Link className="mark" href="/"><Logo /></Link>
      {!quiet && <Menu>{pages.map(([to, name]) => <Link key={to} href={to}>{name}</Link>)}<Link href="/sign-in">Sign in</Link></Menu>}
    </div></header>
  );
}
export function SiteFoot() {
  return (
    <footer className="site-foot"><div className="wrap">
      <p>Flaplist checks what you type against published postal rules. It is not part of the U.S. Postal Service or any customs office. The sender signs, and customs decides.</p>
      <nav aria-label="Footer"><ul>{[...pages, ["/method", "Our sources"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([to, name]) => <li key={to}><Link href={to} prefetch={false}>{name}</Link></li>)}</ul></nav>
    </div></footer>
  );
}
/** A website page. `narrow` is for forms, `text` for reading, `wide` lays itself out. */
export function Site({ children, narrow, text, wide, kraft }: { children: ReactNode; narrow?: boolean; text?: boolean; wide?: boolean; kraft?: boolean }) {
  return <><a className="skip" href="#main">Skip to content</a><SiteHead quiet={narrow} kraft={kraft} /><main id="main" tabIndex={-1}>{wide ? children : <div className="wrap"><div className={`page${narrow ? " narrow" : ""}${text ? " text" : ""}`}>{children}</div></div>}</main><SiteFoot /></>;
}
