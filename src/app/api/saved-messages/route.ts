import { savedMessagesService } from "@/server/services/saved-messages.service";
import { savedMessageInputSchema } from "@/server/dto/saved-messages.dto";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

/** GET /api/saved-messages — my own reusable messages (saved_messages_spec.md §3). */
export async function GET() {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    return ok(await savedMessagesService.list(viewer));
  } catch (error) {
    return handleError(error, "List saved messages");
  }
}

/** POST /api/saved-messages — keep one more. */
export async function POST(req: Request) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const input = savedMessageInputSchema.parse(await req.json());
    return ok(await savedMessagesService.create(input, viewer), 201);
  } catch (error) {
    return handleError(error, "Create saved message");
  }
}
