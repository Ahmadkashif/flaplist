import type { Metadata } from "next";
import { NewBox } from "@/client/box-parts";
import { countries } from "@/engine/rules";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "New box" };
export default async function Page() {
  await pageWorkspace();
  return <><h1>New box</h1><NewBox countries={Object.values(countries).map((c) => ({ id: c.id, name: c.name }))} /></>;
}
