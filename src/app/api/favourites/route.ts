import { favouritesService } from "@/server/services/favourites.service";
import { favouriteKindSchema } from "@/server/dto/favourites.dto";
import { resolveViewer } from "@/server/services/viewer.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

/**
 * GET /api/favourites?kind=carrier|requester — my list of one kind.
 * With `&userId=` — whether I keep that person, and whether I may
 * (favourites_spec.md §3).
 */
export async function GET(req: Request) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const params = new URL(req.url).searchParams;
    const kind = favouriteKindSchema.parse(params.get("kind"));
    const userId = params.get("userId");
    return ok(
      userId
        ? await favouritesService.status(viewer, userId, kind)
        : await favouritesService.list(viewer, kind)
    );
  } catch (error) {
    return handleError(error, "List favourites");
  }
}

/** POST /api/favourites — keep someone I shared a run with. */
export async function POST(req: Request) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    return ok(await favouritesService.add(viewer, await req.json()), 201);
  } catch (error) {
    return handleError(error, "Add favourite");
  }
}
