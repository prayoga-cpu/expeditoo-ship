import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { carrierSearchService } from "@/server/services/carrier-search.service";
import { carrierSearchSchema } from "@/server/dto/carrier-search.dto";
import { rateLimit } from "@/lib/rate-limit";
import { ok, fail, unauthorised, handleError } from "@/lib/api-response";

/** Sixty searches an hour per account: a person looking, not a crawler. */
const LIMIT = 60;
const WINDOW_MS = 60 * 60 * 1000;

/**
 * GET /api/carriers/search?from=&to=&date= — the approved carriers whose
 * opted-in trajet runs from one town to another (carrier_search_spec.md).
 * A session is required and nothing else: the answer is the nine public
 * fields, never a directory.
 */
export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const limit = rateLimit(`carrier-search:${session.user.id}`, LIMIT, WINDOW_MS);
    if (!limit.allowed) {
      return fail(
        "SEARCH_RATE_LIMITED",
        `Too many searches. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }

    const params = Object.fromEntries(new URL(req.url).searchParams);
    const parsed = carrierSearchSchema.safeParse(params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid search", 400);

    return ok(await carrierSearchService.search(session.user.id, parsed.data));
  } catch (error) {
    return handleError(error, "Search carriers");
  }
}
