import type { Person } from "./helpers";

export const newBox = (x: Record<string, unknown> = {}) => ({ country: "PH", ...x });
export const from = { last: "Sample", first: "Ana", phone: "213-555-0100", address1: "1 Example St", city: "Los Angeles", state: "CA", postal: "90026" };
export const to = { last: "Sample", first: "Ben", phone: "+63 2 555 0101", address1: "2 Example St", city: "Manila", postal: "1000" };
export type Row = { id: string; number: number; status: string; lines: string; removed: string; family: string; ready_by: string; country: string };
/** A box with everything answered: two shirts and one towel. */
export async function whole(p: Person, x: Record<string, unknown> = {}, text = "2 men's cotton t-shirts $8\n1 cotton bath towel $6"): Promise<{ box: Row; lines: { id: string; said: string }[] }> {
  const { box } = await p.ok("POST", "/api/boxes", newBox({ text, sender: from, receiver: to, ...x }));
  await p.ok("POST", `/api/boxes/${box.id}/lines`, { origin: "India" });
  return { box, lines: JSON.parse(box.lines) };
}
export const state = async (p: Person, id: string) => (await p.ok("GET", "/api/boxes")).boxes.find((b: { id: string }) => b.id === id);
