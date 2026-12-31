import type { Metadata } from "next";
import { FamilyBack, FamilyDone, FamilyLang } from "@/client/family";
import { AddThings } from "@/client/box-parts";
import { Lines } from "@/client/lines";
import { openParcel, type ParcelRow } from "@/product/book";
import { lineViews, removedOf } from "@/product/look";
import { family as say } from "@/product/family-words";
import { Origins } from "@/product/origins";
import { SiteHead } from "@/product/shell";
import { placeName } from "@/engine/rules";
import { showMoney } from "@/engine/weight";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";

export const metadata: Metadata = { title: "Your box", robots: "noindex" };
/** The family's own page, on their phone and in their language. No names, addresses, codes or store notes. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const token = (await params).token, { row, workspaceName, workspaceId } = await pageShare<ParcelRow>("parcel", token), o = openParcel(scoped(workspaceId), row);
  const g = row.lang, t = (k: keyof typeof say) => say[k][g], shut = row.status !== "open", path = `/api/shared/${token}`;
  // What the family can answer. Weight and code are the store's job, and what went wrong with other boxes is the store's business.
  const lines = lineViews(o).map((l) => ({ ...l, code: "", codeText: undefined, trouble: [], gaps: l.gaps.filter((x) => x !== "weight" && x !== "code") })).map((l) => ({ ...l, flags: l.flags.map(({ settled, ...f }) => (settled ? { ...f, settled: { how: settled.how, why: "", by: "", on: settled.on } } : f)), done: l.gaps.length === 0 && l.flags.every((f) => f.settled) }));
  const left = lines.filter((l) => l.gaps.length > 0).length, gone = removedOf(row);
  return (
    <div lang={g === "tl" ? "fil" : g}><a className="skip" href="#main">{t("skip")}</a><SiteHead quiet /><main id="main" tabIndex={-1}><div className="wrap app family">
      <FamilyLang path={path} lang={g} label={t("lang")} locked={shut} />
      <div><h1>{t("title")} {placeName(o.country, g)}</h1><p className="lead">{shut ? t("shut") : t("lead")} <b>{workspaceName}</b></p></div>
      {!shut && !lines.length && <ul className="tips"><li>{t("tip1")}</li><li>{t("tip2")}</li><li>{t("tip3")}</li></ul>}
      {!shut && <AddThings path={path} family label={t("what")} button={t("add")} hint={t("hint")} />}
      <Lines lines={lines} base={path} lang={g} family locked={shut} /><Origins />
      {o.result.cents > 0 && <p className="lead">{t("total")}: <b>{showMoney(o.result.cents)}</b></p>}
      {!shut && lines.length > 0 && <FamilyDone path={path} done={!!row.listed_at} left={left} words={{ done: t("done"), thanks: t("thanks"), left: t("left"), true: t("true") }} />}
      {!shut && gone.length > 0 && <details className="more"><summary>{t("out")}</summary><ul className="plainlist">{gone.map((l) => <li key={l.id}><span>{l.said}</span><FamilyBack path={path} line={l.id}>{t("back")}</FamilyBack></li>)}</ul></details>}
      <p className="quiet">{t("foot")}</p>
    </div></main></div>
  );
}
