import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ok, unauthorised, handleError } from "@/lib/api-response";
import { walletService } from "@/server/services/wallet.service";

/** GET /api/wallet — the caller's balance, history and top-up options. */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    return ok(await walletService.overview(session.user.id));
  } catch (error) {
    return handleError(error, "Wallet overview");
  }
}
