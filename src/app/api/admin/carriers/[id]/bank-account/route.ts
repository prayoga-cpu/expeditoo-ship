import { resolveViewer } from "@/server/services/viewer.service";
import { carrierBankService } from "@/server/services/carrier-bank.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/carriers/:id/bank-account — the driver's account in full, for
 * the person making the transfer (bank_details_spec.md). Admin and finance
 * only, enforced by the service; each read is written to the file's history.
 * `no-store`: this answer must never sit in a cache.
 */
export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;
    const response = ok(await carrierBankService.reveal(viewer.userId, id));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return handleError(error, "Reveal carrier bank account");
  }
}
