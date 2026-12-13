import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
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

/**
 * A provider's identifier is the server's (spec §7). Nothing that runs in a
 * browser may name one: not a component, not a hook, not a client API type.
 * The admin payments table is the one reader, for refunds, and it is staff-only.
 */
const CLIENT_ROOTS = ["src/features", "src/components"];
const ALLOWED = new Set<string>();
const PROVIDER_ID = /stripeAccountId|stripeCustomerId|stripeAccountStatus|stripeTransferId|\bacct_[A-Za-z0-9]/;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : sources(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("provider identifiers stay on the server", () => {
  it("no client code names a Stripe account, customer or transfer id", () => {
    const naming = CLIENT_ROOTS.flatMap((dir) => sources(join(root, dir)))
      .map((path) => relative(root, path))
      .filter((path) => !ALLOWED.has(path))
      .filter((path) => PROVIDER_ID.test(readFileSync(join(root, path), "utf8")));

    expect(naming).toEqual([]);
  });
});
