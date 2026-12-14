import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { carrierService } from "@/server/services/carrier.service";
import { carrierBankingSchema } from "@/server/dto/carrier.dto";
import { ok, unauthorised, handleError } from "@/lib/api-response";

/**
 * POST /api/carrier/banking
 * The IBAN/BIC and the account holder are validated and kept encrypted in
 * `carrier_bank_accounts`, with the last 4 on the carrier row. Nothing is
 * forwarded anywhere — not to Stripe, not to a bank — so no driver is paid
 * from what this stores (bank_details_spec.md).
 */
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return unauthorised();

    const data = carrierBankingSchema.parse(await req.json());
    return ok(await carrierService.setBanking(session.user.id, data));
  } catch (error) {
    return handleError(error, "Set carrier banking");
  }
}
