import { favouritesService } from "@/server/services/favourites.service";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/** DELETE /api/favourites/:id — stop keeping someone. */
export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;
    await favouritesService.remove(viewer, id);
    return ok({ removed: true });
  } catch (error) {
    return handleError(error, "Remove favourite");
  }
}
