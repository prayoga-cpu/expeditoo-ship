import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { isImpersonated } from "@/lib/impersonation-guard";
import { ok, fail, unauthorised, handleError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { importFileSchema } from "@/server/dto/listing-import.dto";
import { listingImportService } from "@/server/services/listing-import.service";

/**
 * POST /api/listings/import/confirm — our own file, back from the client:
 * each valid row becomes a draft. Never publishes (listing_import_spec.md §4).
 */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    if (isImpersonated(session)) return fail("IMPERSONATED_READ_ONLY", "A borrowed session cannot write.", 403);

    const limit = rateLimit(`listing-import-confirm:${session.user.id}`, 5, 60 * 60 * 1000);
    if (!limit.allowed) {
      return fail("RATE_LIMITED", `Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    const { csv } = importFileSchema.parse(await req.json());
    return ok(await listingImportService.confirm(session.user.id, csv), 201);
  } catch (error) {
    return handleError(error, "Import listings: confirm");
  }
}
