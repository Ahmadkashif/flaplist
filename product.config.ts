/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Flaplist",
  /** Short, lower case. Used for cookies and file names. */
  slug: "flaplist",
  port: 5236,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. Boxes are counted by the month. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 3, storageMb: 200, boxes: 10 } } as Plan,
  plans: [
    { id: "counter", name: "Counter", monthly: 49, currency: "USD", stripePriceEnv: "STRIPE_PRICE_COUNTER", limits: { members: 5, storageMb: 2000, boxes: 200 } },
    { id: "season", name: "Busy counter", monthly: 99, currency: "USD", stripePriceEnv: "STRIPE_PRICE_SEASON", limits: { members: 15, storageMb: 10000, boxes: 1000 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
