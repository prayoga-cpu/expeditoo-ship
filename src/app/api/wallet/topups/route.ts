import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ok, unauthorised, handleError } from "@/lib/api-response";
import { startTopupSchema } from "@/server/dto/wallet.dto";
import { walletService } from "@/server/services/wallet.service";

/**
 * POST /api/wallet/topups — start a top-up by card (answers a Checkout URL)
 * or by bank transfer (answers the reference to write on the transfer).
 */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    const input = startTopupSchema.parse(await req.json());
    return ok(await walletService.startTopup(session.user.id, input), 201);
  } catch (error) {
    return handleError(error, "Wallet top-up");
  }
}
