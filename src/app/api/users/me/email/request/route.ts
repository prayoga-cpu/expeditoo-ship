import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { fail, handleError, ok, unauthorised } from "@/lib/api-response";
import { isImpersonated } from "@/lib/impersonation-guard";
import { rateLimit } from "@/lib/rate-limit";
import { requestEmailChangeSchema } from "@/server/dto/change-email.dto";
import { changeEmailService } from "@/server/services/change-email.service";

/** Five asks an hour per account (change_email_spec.md §6): a person, not a script. */
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;

/** POST /api/users/me/email/request — sends a code to the new address. */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const limit = rateLimit(`change-email:${session.user.id}`, LIMIT, WINDOW_MS);
    if (!limit.allowed) {
      return fail("CHANGE_EMAIL_RATE_LIMITED", `Too many tries. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    const parsed = requestEmailChangeSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return fail("INVALID_EMAIL", "Invalid e-mail address", 400);

    return ok(
      await changeEmailService.request(
        {
          userId: session.user.id,
          email: session.user.email,
          name: session.user.name,
          impersonated: isImpersonated(session),
        },
        parsed.data
      )
    );
  } catch (error) {
    return handleError(error, "Request an e-mail change");
  }
}
