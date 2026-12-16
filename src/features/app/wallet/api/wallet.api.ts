import { api } from "@/lib/fetcher";

export interface WalletTransaction {
  id: string;
  kind: "topup" | "payment" | "refund";
  method: "card" | "bank_transfer" | null;
  amountCents: number;
  status: "pending" | "completed" | "cancelled";
  reference: string;
  createdAt: string;
  settledAt: string | null;
}

export interface WalletOverview {
  balanceCents: number;
  transactions: WalletTransaction[];
  /** Where a bank transfer is sent; null when that lane is not offered. */
  bankTransfer: { holder: string; iban: string; bic: string } | null;
  limits: { minCents: number; maxCents: number; balanceMaxCents: number };
}

export interface StartedTopup {
  transaction: WalletTransaction;
  /** The Checkout page for a card top-up; null when there is none to open. */
  checkoutUrl: string | null;
}

export interface PendingTransfer {
  id: string;
  reference: string;
  amountCents: number;
  createdAt: string;
  userName: string;
  userEmail: string;
}

export const walletApi = {
  overview: () => api.get<WalletOverview>("/api/wallet"),
  startTopup: (input: { amountCents: number; method: "card" | "bank_transfer" }) =>
    api.post<StartedTopup>("/api/wallet/topups", input),
  confirmTopup: (id: string) => api.post<WalletTransaction>(`/api/wallet/topups/${id}/confirm`),
  cancelTransfer: (id: string) => api.post<WalletTransaction>(`/api/wallet/topups/${id}/cancel`),
  pendingTransfers: () => api.get<PendingTransfer[]>("/api/admin/wallet/transfers"),
  settleTransfer: (id: string, received: boolean) =>
    api.post<{ id: string; status: string }>(`/api/admin/wallet/transfers/${id}`, { received }),
};
