import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RowList } from "../row-list";

/**
 * mobile_density_spec.md §9.5. Below `sm` a list of repeated items is a run of
 * edge-to-edge rows; from `sm` it is the stack of cards it always was. The
 * component only marks the list (`data-slot="row-list"`); the phone layout is
 * `globals.css`, which jsdom does not apply — so this pins the marker, the
 * rules and the lists that wear it, not a layout. The layout itself was
 * measured in Chromium at 360 / 390 / 430 and at 640 / 820 / 1280.
 */

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const css = read("src/app/globals.css");

/** The body of the phone block that holds the row-list rules. */
function phoneBlock(): string {
  const start = css.indexOf('@media (max-width: 639.98px) {\n  [data-slot="row-list"]');
  expect(start).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") depth -= 1;
    if (depth === 0) return css.slice(start, i + 1);
  }
  throw new Error("unclosed @media block");
}

/** The declarations of one rule, by its exact selector line(s). */
function rule(block: string, selector: string): string {
  const at = block.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThan(-1);
  return block.slice(at, block.indexOf("}", at));
}

describe("RowList", () => {
  it("marks the list and adds no class of its own", () => {
    const { container } = render(
      <RowList className="space-y-2 sm:space-y-3">
        <div>one</div>
        <div>two</div>
      </RowList>
    );
    const list = container.firstElementChild;
    expect(list?.tagName).toBe("DIV");
    expect(list?.getAttribute("data-slot")).toBe("row-list");
    // From `sm` the caller's classes are the whole list, as before.
    expect(list?.getAttribute("class")).toBe("space-y-2 sm:space-y-3");
    expect(list?.children).toHaveLength(2);
  });

  it("marks a list element of the caller's own with asChild", () => {
    const { container } = render(
      <RowList asChild>
        <ul className="space-y-3">
          <li>one</li>
        </ul>
      </RowList>
    );
    const list = container.firstElementChild;
    expect(list?.tagName).toBe("UL");
    expect(list?.getAttribute("data-slot")).toBe("row-list");
    expect(list?.getAttribute("class")).toBe("space-y-3");
  });
});

describe("the phone rows in globals.css", () => {
  const block = phoneBlock();

  it("apply below sm only, in a query iOS Safari 15 reads", () => {
    expect(block.startsWith("@media (max-width: 639.98px)")).toBe(true);
    expect(css.match(/\[data-slot="row-list"\]/g)?.length).toBe(
      block.match(/\[data-slot="row-list"\]/g)?.length
    );
  });

  it("are unlayered, so they beat the items' own utilities without !important", () => {
    // At the top level of the file: inside no @layer, @supports or rule.
    const before = css.slice(0, css.indexOf(block)).replace(/\/\*[\s\S]*?\*\//g, "");
    const depth = [...before].reduce((d, c) => d + (c === "{" ? 1 : c === "}" ? -1 : 0), 0);
    expect(depth).toBe(0);
    expect(block).not.toContain("@layer");
    expect(block).not.toContain("!important");
  });

  it("take the list through the shells' 8px gutter to both edges", () => {
    const list = rule(block, '  [data-slot="row-list"]');
    expect(list).toContain("margin-inline: -0.5rem;");
    expect(list).toContain("width: calc(100% + 1rem);");
    expect(list).toContain("max-width: none;");
    expect(list).toContain("gap: 0;");
    expect(rule(block, '  [data-slot="row-list"] > *')).toContain("margin-block: 0;");
  });

  it("flatten the item, or the one card it wraps, into a row with a line under it", () => {
    for (const selector of [
      '  [data-slot="row-list"] > :not(:has(> [data-slot="card"]))',
      '  [data-slot="row-list"] > * > [data-slot="card"]',
    ]) {
      const surface = rule(block, selector);
      expect(surface).toContain("border-radius: 0;");
      expect(surface).toContain("border-width: 0 0 1px;");
      // The drop shadow only: a ring (`--tw-ring-shadow`) is another layer.
      expect(surface).toContain("--tw-shadow: 0 0 #0000;");
      expect(surface).not.toMatch(/box-shadow\s*:/);
    }
  });

  it("show a highlighted row's colour as a bar on its left, not a ring", () => {
    const accent = rule(
      block,
      '  [data-slot="row-list"] > [data-accent],\n  [data-slot="row-list"] > * > [data-accent]'
    );
    expect(accent).toContain("border-left-width: 3px;");
    expect(accent).toContain("border-bottom-color: var(--border);");
    expect(accent).toContain("--tw-ring-shadow: 0 0 #0000;");
  });

  it("draw a full-width row's focus ring inside it, where the screen cannot clip it", () => {
    const focus = rule(
      block,
      '  [data-slot="row-list"] > :focus-visible,\n  [data-slot="row-list"] > * > :focus-visible'
    );
    expect(focus).toContain("outline-offset: -2px;");
    expect(focus).toContain("--tw-ring-inset: inset;");
  });

  it("leave every state the item draws: no text colour, background, opacity or padding", () => {
    expect(block).not.toMatch(/(?:^|[\s;{])(?:background|background-color|color|opacity|padding)[\w-]*\s*:/m);
  });
});

describe("the lists that wear it", () => {
  it.each([
    "src/features/app/home/ui/JobBoard.tsx",
    "src/features/app/offers/ui/MyOffers.tsx",
    "src/features/app/listing/ui/MyRequestsPanel.tsx",
    "src/features/app/listing/ui/RequestsMap.tsx",
    "src/features/app/listing/ui/DeliveryHistoryPanel.tsx",
    "src/features/app/listing/ui/JobDetail.tsx",
    "src/features/app/listing/ui/AvailableCarriersPanel.tsx",
    "src/features/app/deliveries/ui/Deliveries.tsx",
    "src/features/app/carrier/ui/PlannedTripsPanel.tsx",
    "src/features/app/carrier/ui/PendingOffersPanel.tsx",
    "src/features/app/carrier/ui/ActiveTripsPanel.tsx",
    "src/features/app/carrier/ui/CompletedTripsPanel.tsx",
    "src/features/app/carrier/ui/CarrierFleetScreen.tsx",
    "src/features/app/notifications/ui/Notifications.tsx",
    "src/features/app/messages/ui/Messages.tsx",
    "src/features/app/profile/ui/Reviews.tsx",
    "src/features/app/profile/ui/AddressManagement.tsx",
    "src/features/app/profile/ui/PublicProfile.tsx",
    "src/features/app/withdrawals/ui/WithdrawalPanel.tsx",
    "src/features/app/driver/ui/MyShipments.tsx",
    "src/features/app/admin/ui/AwardQueue.tsx",
    "src/features/app/admin/ui/AdminSupportChats.tsx",
    "src/features/app/admin/ui/user-activity/PagedList.tsx",
    "src/features/app/feedback/ui/FeedbackConsole.tsx",
    "src/features/app/incidents/ui/IncidentQueue.tsx",
    "src/features/app/withdrawals/ui/WithdrawalQueue.tsx",
  ])("%s renders its items in a RowList", (path) => {
    expect(read(path)).toMatch(/<RowList[\s>]/);
  });

  it("keeps the tiles of « Mes demandes » and the dashboard's digest as cards", () => {
    const panel = read("src/features/app/listing/ui/MyRequestsPanel.tsx");
    const tiles = panel.slice(panel.indexOf('view === "cards"'), panel.indexOf("<RequestTile"));
    expect(tiles).not.toContain("<RowList");
    const digest = read("src/features/app/listing/ui/RequestViews.tsx");
    expect(digest).not.toContain("RowList");
  });
});
