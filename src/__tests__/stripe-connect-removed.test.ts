import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The Stripe Connect lane stays off the site (stripe_connect_removed_spec.md).
 *
 * The client asked for it to be taken out on 13 December after an account of
 * his was compromised. These are the doors it had: bring one back and this
 * fails, which is the point. Reopening it is a decision for the client, with
 * the spec changed first.
 */
const root = process.cwd();
const gone = [
  "src/app/api/stripe/connect",
  "src/app/api/users/me/stripe-status",
  "src/app/api/cron/release-payouts",
  "src/features/app/withdrawals/ui/AutoPayoutCard.tsx",
];

describe("Stripe Connect is not on the site", () => {
  it.each(gone)("%s does not exist", (path) => {
    expect(existsSync(join(root, path))).toBe(false);
  });

  it("no schedule sends transfers to drivers", () => {
    const workflow = readFileSync(join(root, ".github/workflows/scheduled-jobs.yml"), "utf8");
    expect(workflow).not.toContain("release-payouts");
  });

  it("no catalogue offers a driver a Stripe account", () => {
    for (const lang of ["fr", "en"]) {
      const catalogue = JSON.parse(readFileSync(join(root, `messages/${lang}.json`), "utf8"));
      expect(catalogue.withdrawals.auto).toBeUndefined();
      expect(JSON.stringify(catalogue.withdrawals)).not.toMatch(/Stripe/i);
    }
  });
});
