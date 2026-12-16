import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ok, unauthorised, handleError } from "@/lib/api-response";
import { walletService } from "@/server/services/wallet.service";

/** GET /api/admin/wallet/transfers — bank transfers awaiting finance. */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    return ok(await walletService.pendingTransfers(session.user.id));
  } catch (error) {
    return handleError(error, "Wallet transfers");
  }
}
