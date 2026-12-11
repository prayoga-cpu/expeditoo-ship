import { NextRequest, NextResponse } from "next/server";
import { cronHealthService } from "@/server/services/cron-health.service";
import { payoutReleaseService } from "@/server/services/payout-release.service";
import { isAuthorisedCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/cron/release-payouts
 *
 * Sends what drivers have earned to their own Stripe account, 48 h after the
 * delivery, when nothing was reported on it (automatic_payouts_spec.md §3).
 * Only a driver who switched automatic transfers on is paid here; everyone
 * else keeps the withdrawal request an operator pays by hand.
 *
 * This route moves real money on production. It was removed on 30 October
 * and came back on the client's request of 10 December (STATUS K1).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorisedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await payoutReleaseService.releaseDue();
    // A refused transfer goes back in the driver's balance and is tried again
    // at the next run: the sweep itself has worked, so the card stays green
    // and the count says what happened.
    await cronHealthService.record("release-payouts", true);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    await cronHealthService.record("release-payouts", false, error);
    console.error("Release payouts job failed:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
