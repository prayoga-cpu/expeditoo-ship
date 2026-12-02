/**
 * The fictional cast of `pnpm db:seed:demo` — every address is on the reserved
 * `@demo.expeditop.test` domain, so nothing here is a real person. Roles are
 * the seed's (`src/scripts/seed-demo-data.ts`).
 */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo-expeditop-2026";

export const ACCOUNTS = {
  /** A requester: posts jobs, counters, accepts. */
  requester: "camille@demo.expeditop.test",
  /** A second requester, for isolation checks. */
  requester2: "helene@demo.expeditop.test",
  /** An approved carrier who bids. */
  carrier: "julien@demo.expeditop.test",
  carrier2: "nadia@demo.expeditop.test",
  admin: "admin@demo.expeditop.test",
  operator: "operator@demo.expeditop.test",
} as const;

export type Who = keyof typeof ACCOUNTS;

export const statePath = (who: Who) => `testing/.auth/devices/${who}.json`;
