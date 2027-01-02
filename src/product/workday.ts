import { dayOf, zoneOf } from "../server/zone.ts";

const DAY = 86400_000;
const nth = (day: Date, n: number) => Math.ceil(day.getUTCDate() / 7) === n;
/** The federal holidays, when the post is closed. One on a Sunday is kept on the Monday. */
function holiday(d: Date): boolean {
  const m = d.getUTCMonth() + 1, date = d.getUTCDate(), week = d.getUTCDay(), on = (x: Date) => ["1-1", "6-19", "7-4", "11-11", "12-25"].includes(`${x.getUTCMonth() + 1}-${x.getUTCDate()}`);
  if (on(d) || (week === 1 && on(new Date(d.getTime() - DAY)))) return true;
  if (week === 4) return m === 11 && nth(d, 4);
  return week === 1 && ((m === 1 && nth(d, 3)) || (m === 2 && nth(d, 3)) || (m === 5 && date > 24) || (m === 9 && nth(d, 1)) || (m === 10 && nth(d, 2)));
}

/** A moment in shop hours, in the workspace's zone, on the last day that the post was open, `daysAgo` or earlier. */
export function workday(ws: { id: string }, daysAgo: number, hour: number, minute = 0): string {
  let d = new Date(Date.parse(`${dayOf(ws, Date.now())}T00:00:00Z`) - daysAgo * DAY);
  while ([0, 6].includes(d.getUTCDay()) || holiday(d)) d = new Date(d.getTime() - DAY);
  const want = d.getTime() + (hour * 60 + minute) * 60_000;
  const there = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zoneOf(ws).zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(want)).map((x) => [x.type, x.value]));
  return new Date(want - (Date.parse(`${there.year}-${there.month}-${there.day}T${there.hour}:${there.minute}:00Z`) - want)).toISOString();
}
