import type { CarrierStatus } from "@/db/schema/carriers";
import { api, toQuery } from "@/lib/fetcher";

export interface Withdrawal {
  id: string;
  carrierId: string;
  amountCents: number;
  currency: string;
  status: "requested" | "approved" | "paid" | "rejected";
  reference: string | null;
  decisionNote: string | null;
  createdAt: string;
  decidedAt: string | null;
  paidAt: string | null;
}

export interface WithdrawalBalance {
  availableCents: number;
  deliveries: number;
  /** Earned but held by an open problem report (client_feedback_2026_10_29_spec.md §N4). */
  heldCents: number;
  heldDeliveries: number;
  minimumCents: number;
  canRequest: boolean;
  openRequest: Withdrawal | null;
  history: Withdrawal[];
  /**
   * Any payout row, in any status — not the same question as
   * `deliveries > 0`, which counts only unclaimed ones. The empty state hangs
   * off this so a driver mid-withdrawal is not greeted as a newcomer.
   */
  hasEverEarned: boolean;
  /** Their application state, or `null` if they never made one. */
  carrierStatus: CarrierStatus | null;
  /**
   * The automatic transfer to the driver's own Stripe account: not set up,
   * opened and not finished, or on (automatic_payouts_spec.md §2).
   */
  autoPayout: "off" | "pending" | "active";
  /** Hours between a delivery and its automatic transfer. */
  autoPayoutHoldHours: number;
}

export interface ReviewRow extends Withdrawal {
  carrierName: string | null;
  carrierEmail: string;
  ibanLast4: string | null;
  bicLast4: string | null;
}

export interface DecideInput {
  action: "approve" | "reject" | "mark_paid";
  reference?: string;
  note?: string;
  /** What the operator saw: a request that moved on since is refused. */
  seenStatus?: "requested" | "approved";
}

export const withdrawalsApi = {
  balance: () => api.get<WithdrawalBalance>("/api/carrier/withdrawals"),

  /** No body: a request always claims the whole available balance. */
  request: () => api.post<Withdrawal>("/api/carrier/withdrawals"),

  /** Opens (or re-opens) Stripe's onboarding; the answer is where to go. */
  startAutoPayout: () => api.post<{ url: string }>("/api/stripe/connect"),

  /** A one-time link to the driver's own Stripe dashboard. */
  payoutDashboard: () => api.get<{ url: string }>("/api/stripe/connect/dashboard"),

  review: (status?: string) =>
    api.get<ReviewRow[]>(`/api/admin/withdrawals${toQuery({ status })}`),

  decide: (id: string, input: DecideInput) =>
    api.post<Withdrawal>(`/api/admin/withdrawals/${id}`, input),
};
