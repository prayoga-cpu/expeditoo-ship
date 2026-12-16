import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ok, unauthorised, handleError } from "@/lib/api-response";
import { walletService } from "@/server/services/wallet.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/** POST /api/wallet/topups/:id/confirm */
export async function POST(_req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    return ok(await walletService.confirmCardTopup(session.user.id, id));
  } catch (error) {
    return handleError(error, "Wallet top-up confirm");
  }
}
