import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ok, unauthorised, handleError } from "@/lib/api-response";
import { settleTransferSchema } from "@/server/dto/wallet.dto";
import { walletService } from "@/server/services/wallet.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/admin/wallet/transfers/:id — finance records that a bank transfer
 * arrived (`received: true`, the balance is credited) or never did.
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();
    const { received } = settleTransferSchema.parse(await req.json());
    return ok(await walletService.settleTransfer(session.user.id, id, received));
  } catch (error) {
    return handleError(error, "Settle wallet transfer");
  }
}
