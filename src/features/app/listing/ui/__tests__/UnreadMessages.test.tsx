import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import fr from "../../../../../../messages/fr.json";
import type { Job } from "../../types";
import { RequestCompactRow, RequestTile } from "../RequestViews";
import { UnreadMessagesLink } from "../UnreadMessages";

/**
 * U10 of the December sheet: « une pastille au niveau de l'annonce pour
 * signifier un message non lu ». The count comes from `GET /api/listings/me`.
 */

const JOB = {
  id: "job_1",
  reference: 100042,
  status: "open",
  title: "Armoire normande",
  pickupCity: "Caen",
  dropoffCity: "Rennes",
  pickupFrom: "2026-12-10T08:00:00.000Z",
  pickupUntil: "2026-12-10T16:00:00.000Z",
  isFlexible: false,
  budgetCents: 25_000,
  offersCount: 2,
  origin: "direct",
  expiresAt: "2026-12-10T02:00:00.000Z",
} as Job;

const wrap = (ui: React.ReactNode) =>
  render(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="Europe/Paris">
      {ui}
    </NextIntlClientProvider>
  );

describe("the unread badge on a request (U10)", () => {
  it.each([
    ["list row", RequestCompactRow],
    ["card", RequestTile],
  ] as const)("shows the count on the %s", (_name, View) => {
    wrap(<View job={{ ...JOB, unreadMessages: 3 }} />);
    expect(screen.getByTestId("unread-badge")).toHaveTextContent("3 messages non lus");
  });

  it.each([0, undefined])("shows nothing when the count is %s", (count) => {
    wrap(<RequestCompactRow job={{ ...JOB, unreadMessages: count }} />);
    expect(screen.queryByTestId("unread-badge")).toBeNull();
  });

  it("says one message in the singular", () => {
    wrap(<RequestTile job={{ ...JOB, unreadMessages: 1 }} />);
    expect(screen.getByTestId("unread-badge")).toHaveTextContent("1 message non lu");
  });

  it("links the detailed row to this request's conversations", () => {
    wrap(<UnreadMessagesLink jobId="job_1" count={2} />);
    expect(screen.getByRole("link", { name: /Lire les 2 messages non lus/ })).toHaveAttribute(
      "href",
      "/messages?listing=job_1"
    );
  });
});
