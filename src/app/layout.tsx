import type { Metadata } from "next";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const description = "Flaplist turns \"clothes, coffee, a phone\" into the customs list the postal service asks for. In English, Spanish or Tagalog, checked against what each country refuses.";
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.appUrl), title: { default: `${product.name}: know what can go before you tape the box`, template: `%s | ${product.name}` }, description,
  openGraph: { type: "website", siteName: product.name, images: [{ url: "/share.png", width: 1200, height: 630, alt: "An open carton of shirts, coffee, shampoo and chocolate, each with a sticker saying if it can go" }] }, twitter: { card: "summary_large_image" },
});
export const viewport = { themeColor: "#d79f62" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" href="/fonts/atkinson.woff2" as="font" type="font/woff2" crossOrigin="" /><link rel="preload" href="/fonts/stencil.woff2" as="font" type="font/woff2" crossOrigin="" /></head><body>{children}</body></html>;
}
