"use client";

import { useFormatter } from "next-intl";
import type { Job } from "../types";

type TimedJob = Pick<
  Job,
  "pickupFrom" | "pickupUntil" | "isFlexible" | "dropoffIsFlexible" | "pickupWindows"
>;

/**
 * What a request's dates need said beside them since each end answers for
 * itself (R12) and a pickup may name several days (R14,
 * timing_per_end_spec.md §4):
 *
 * - `flexible` — which ends are flexible, or `null` when neither is;
 * - `dates` — « 12 déc., 14 déc., 20 déc. » when several days were named;
 * - `pickup` — the window to print for the pickup: the first named day's, not
 *   the envelope, which would read as one window from the 12th to the 20th.
 */
export function useTimingNotes(job: TimedJob) {
  const format = useFormatter();
  const dropoffFlexible = job.dropoffIsFlexible ?? job.isFlexible;
  const several = job.pickupWindows && job.pickupWindows.length > 1 ? job.pickupWindows : null;

  const flexible: "both" | "pickup" | "dropoff" | null =
    job.isFlexible && dropoffFlexible
      ? "both"
      : job.isFlexible
        ? "pickup"
        : dropoffFlexible
          ? "dropoff"
          : null;

  return {
    flexible,
    dates: several
      ? several
          .map((window) =>
            format.dateTime(new Date(window.from), { day: "numeric", month: "short" })
          )
          .join(", ")
      : null,
    pickup: several
      ? { from: several[0].from, until: several[0].until }
      : { from: job.pickupFrom, until: job.pickupUntil },
  };
}
