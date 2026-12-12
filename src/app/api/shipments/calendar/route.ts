import { z } from "zod";
import { shipmentService } from "@/server/services/shipment.service";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

/** A month grid is at most six weeks; two months leaves room for a wide view. */
const MAX_RANGE_MS = 62 * 24 * 60 * 60 * 1000;

const querySchema = z
  .object({
    from: z.coerce.date(),
    to: z.coerce.date(),
  })
  .refine((q) => q.to.getTime() > q.from.getTime(), "RANGE_INVERTED")
  .refine((q) => q.to.getTime() - q.from.getTime() <= MAX_RANGE_MS, "RANGE_TOO_WIDE");

/**
 * GET /api/shipments/calendar?from=&to=
 * The caller's own pickups and deliveries inside the range, for the calendar
 * on « Suivi » (docs/specs/delivery_calendar_spec.md).
 */
export async function GET(req: Request) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const range = querySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
    return ok(await shipmentService.getCalendar(viewer, range));
  } catch (error) {
    return handleError(error, "Shipment calendar");
  }
}
