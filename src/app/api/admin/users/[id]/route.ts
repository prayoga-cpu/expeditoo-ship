import { resolveViewer } from "@/server/services/viewer.service";
import { deleteUserAccount } from "@/server/services/admin.service";
import { ok, unauthorised, handleError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * DELETE /api/admin/users/:id
 *
 * Deletes the account in place: the row stays, stripped of what identifies
 * the person, and they are told by e-mail (docs/specs/account_deletion_spec.md).
 * Refused for admins, the acting admin, the system account, an account
 * already deleted, and one with a run still under way.
 */
export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const viewer = await resolveViewer();
    if (!viewer) return unauthorised();

    const { id } = await params;

    return ok(await deleteUserAccount(id, viewer.userId));
  } catch (error) {
    return handleError(error, "Delete user");
  }
}
