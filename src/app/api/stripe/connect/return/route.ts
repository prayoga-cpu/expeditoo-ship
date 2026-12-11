import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { stripeService } from "@/server/services/stripe.service";
import { isImpersonated } from "@/lib/impersonation-guard";
import { appUrl } from "@/lib/app-url";

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session?.user?.id && !isImpersonated(session)) {
    console.log("Stripe Return: Checking status for user", session.user.id);
    // Manually force a status check since webhooks might not trigger locally.
    // Skipped for an admin viewing the account: this overwrites the user's
    // payout status, and no admin navigation should be able to do that.
    await stripeService.checkAccountStatus(session.user.id);
  } else {
    console.log("Stripe Return: No session found");
  }

  // Back to « Mes gains », where the onboarding was started and where the
  // card reads the status the check above just wrote (STATUS K1).
  return NextResponse.redirect(`${appUrl()}/carrier/withdrawals?stripe=return`);
}
