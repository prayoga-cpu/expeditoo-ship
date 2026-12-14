import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { fail, handleError, ok, unauthorised } from "@/lib/api-response";
import { isImpersonated } from "@/lib/impersonation-guard";
import { rateLimit } from "@/lib/rate-limit";
import { confirmEmailChangeSchema } from "@/server/dto/change-email.dto";
import { changeEmailService } from "@/server/services/change-email.service";

const LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;

/** POST /api/users/me/email/confirm — the typed code moves the account to the new address. */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const limit = rateLimit(`change-email-confirm:${session.user.id}`, LIMIT, WINDOW_MS);
    if (!limit.allowed) {
      return fail("CHANGE_EMAIL_RATE_LIMITED", `Too many tries. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    const parsed = confirmEmailChangeSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return fail("INVALID_CODE", "Invalid code", 400);

    return ok(
      await changeEmailService.confirm(
        {
          userId: session.user.id,
          email: session.user.email,
          name: session.user.name,
          impersonated: isImpersonated(session),
        },
        parsed.data,
        session.session.token
      )
    );
  } catch (error) {
    return handleError(error, "Confirm an e-mail change");
  }
}
