import { shipmentContactService } from "@/server/services/shipment-contact.service";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/shipments/:id/contact
 * The other party's phone, once the job is awarded and paid (phones_spec.md §3).
 */
export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;
    return ok(await shipmentContactService.forViewer(id, viewer));
  } catch (error) {
    return handleError(error, "Get shipment contact");
  }
}
