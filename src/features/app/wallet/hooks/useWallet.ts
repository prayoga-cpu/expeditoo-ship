"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ApiError } from "@/lib/fetcher";
import { walletApi } from "../api/wallet.api";

const KNOWN = [
  "TOPUP_AMOUNT_OUT_OF_RANGE",
  "WALLET_BALANCE_LIMIT",
  "BANK_TRANSFER_UNAVAILABLE",
  "TOO_MANY_PENDING_TRANSFERS",
  "TOPUP_NOT_FOUND",
  "TOPUP_ALREADY_SETTLED",
  "FORBIDDEN",
];

function useWalletError() {
  const t = useTranslations("wallet.errors");
  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "";
    toast.error(KNOWN.includes(code) ? t(code) : t("generic"));
  };
}

export function useWalletOverview() {
  return useQuery({ queryKey: ["wallet", "overview"], queryFn: walletApi.overview });
}

export function useStartTopup() {
  const queryClient = useQueryClient();
  const onError = useWalletError();
  return useMutation({
    mutationFn: walletApi.startTopup,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    onError,
  });
}

export function useConfirmTopup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: walletApi.confirmTopup,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["wallet"] }),
  });
}

export function useCancelTransfer() {
  const queryClient = useQueryClient();
  const onError = useWalletError();
  return useMutation({
    mutationFn: walletApi.cancelTransfer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    onError,
  });
}

export function usePendingTransfers() {
  return useQuery({ queryKey: ["wallet", "transfers"], queryFn: walletApi.pendingTransfers });
}

export function useSettleTransfer() {
  const queryClient = useQueryClient();
  const onError = useWalletError();
  return useMutation({
    mutationFn: ({ id, received }: { id: string; received: boolean }) =>
      walletApi.settleTransfer(id, received),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    onError,
  });
}
