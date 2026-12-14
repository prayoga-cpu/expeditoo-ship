import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { ok, fail, unauthorised, handleError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { importFileSchema } from "@/server/dto/listing-import.dto";
import { listingImportService } from "@/server/services/listing-import.service";

/**
 * POST /api/listings/import — read a file of requests and say what it would
 * become. Creates nothing (listing_import_spec.md §3).
 */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const limit = rateLimit(`listing-import:${session.user.id}`, 10, 60 * 1000);
    if (!limit.allowed) {
      return fail("RATE_LIMITED", `Too many attempts. Try again in ${limit.retryAfter} seconds.`, 429);
    }

    const { csv } = importFileSchema.parse(await req.json());
    return ok(await listingImportService.analyse(csv));
  } catch (error) {
    return handleError(error, "Import listings: analyse");
  }
}
