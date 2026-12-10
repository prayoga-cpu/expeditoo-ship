import { savedMessagesService } from "@/server/services/saved-messages.service";
import { savedMessageInputSchema } from "@/server/dto/saved-messages.dto";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/saved-messages/:id — rewrite one of mine. */
export async function PATCH(req: Request, { params }: Context) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;
    const input = savedMessageInputSchema.parse(await req.json());
    return ok(await savedMessagesService.update(id, input, viewer));
  } catch (error) {
    return handleError(error, "Update saved message");
  }
}

/** DELETE /api/saved-messages/:id — remove one of mine. */
export async function DELETE(_req: Request, { params }: Context) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;
    return ok(await savedMessagesService.remove(id, viewer));
  } catch (error) {
    return handleError(error, "Delete saved message");
  }
}
