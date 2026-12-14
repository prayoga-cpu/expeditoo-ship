import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { carrierSearchService } from "@/server/services/carrier-search.service";
import { carrierSearchContactSchema } from "@/server/dto/carrier-search.dto";
import { rateLimit } from "@/lib/rate-limit";
import { ok, fail, unauthorised, handleError } from "@/lib/api-response";

/** Twenty first messages an hour per account, as on a job's own tab. */
const LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;

/**
 * POST /api/carriers/search/contact — open a thread with the carrier behind
 * `matchId`. The search is re-run and a match it does not return is refused:
 * that re-run is the authorisation (carrier_search_spec.md §3).
 */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const limit = rateLimit(`carrier-search-contact:${session.user.id}`, LIMIT, WINDOW_MS);
    if (!limit.allowed) {
      return fail(
        "CONTACT_RATE_LIMITED",
        `Too many contacts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }

    const parsed = carrierSearchContactSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid contact", 400);

    return ok(await carrierSearchService.contact(session.user.id, parsed.data), 201);
  } catch (error) {
    return handleError(error, "Contact carrier from search");
  }
}
