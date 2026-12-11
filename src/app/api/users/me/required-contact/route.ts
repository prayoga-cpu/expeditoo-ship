import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { handleError, ok, unauthorised } from "@/lib/api-response";
import { isImpersonated } from "@/lib/impersonation-guard";
import { requiredContactService } from "@/server/services/required-contact.service";

/**
 * GET /api/users/me/required-contact — does this account still owe a phone
 * or an address (required_contact_spec.md §2)? The app shells ask it once and
 * hold the page behind a dialog until the answer is « complete ».
 */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    return ok(await requiredContactService.status(session.user.id, isImpersonated(session)));
  } catch (error) {
    return handleError(error, "Get required contact details");
  }
}

/** PUT /api/users/me/required-contact — gives what was missing. */
export async function PUT(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const body = await req.json().catch(() => ({}));
    return ok(await requiredContactService.complete(session.user.id, body));
  } catch (error) {
    return handleError(error, "Save required contact details");
  }
}
