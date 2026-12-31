import { newBox, whole } from "./box";
import { pdf, type Person, upload } from "./helpers";

const box = async (p: Person) => `/api/boxes/${(await whole(p, { text: "SECRET-A" })).box.id}`;
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/boxes/[id]": { make: box, change: { note: "stolen" } },
  "/api/boxes/[id]/lines": { make: async (p) => `${await box(p)}/lines`, change: { text: "stolen" } },
  "/api/boxes/[id]/lines/[line]": { make: async (p) => { const { box: b } = await p.ok("POST", "/api/boxes", newBox({ text: "SECRET-A" })); return `/api/boxes/${b.id}/lines/${JSON.parse(b.lines)[0].id}`; }, change: { quantity: 9 } },
  "/api/boxes/[id]/papers": { make: async (p) => `${await box(p)}/papers`, change: { kind: "family" } },
  "/api/boxes/[id]/csv": { make: async (p) => `${await box(p)}/csv` },
  "/api/boxes/[id]/copy": { make: async (p) => `${await box(p)}/copy` },
  "/api/papers/[id]": { make: async (p) => `/api/papers/${(await p.ok("POST", `${await box(p)}/papers`, { kind: "family" })).paper.id}` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
