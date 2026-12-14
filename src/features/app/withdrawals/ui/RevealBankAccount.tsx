"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { api, isRefusal } from "@/lib/fetcher";

interface Revealed {
  holderName: string;
  accountNumber: string;
  bic: string;
}

/**
 * « Afficher l'IBAN » — for the person about to make the transfer. Admin and
 * finance accounts only: the button is not offered to anyone else, and the
 * server refuses them anyway. Each reveal is written to the driver file's
 * history, so the button says so. The account is held in this component and
 * forgotten when it is hidden (bank_details_spec.md §4).
 */
export function RevealBankAccount({ carrierRecordId }: { carrierRecordId: string }) {
  const t = useTranslations("withdrawals.bank");
  const { user } = useAuth();
  const [account, setAccount] = useState<Revealed | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "missing" | "failed">("idle");

  const allowed = user?.roles?.some((role) => role === "admin" || role === "finance");
  if (!allowed) return null;

  async function reveal() {
    setState("loading");
    try {
      setAccount(
        await api.get<Revealed>(
          `/api/admin/carriers/${encodeURIComponent(carrierRecordId)}/bank-account`
        )
      );
      setState("idle");
    } catch (error) {
      const code = isRefusal(error) ? error.code : "";
      setState(code === "BANK_ACCOUNT_NOT_ON_FILE" ? "missing" : "failed");
    }
  }

  if (account) {
    return (
      <div className="mt-2 space-y-1 rounded-md border bg-muted/40 p-2 text-xs">
        <p>
          <span className="text-muted-foreground">{t("holder")} </span>
          <span className="font-medium">{account.holderName}</span>
        </p>
        <p className="break-all font-mono">{account.accountNumber}</p>
        <p className="font-mono">{account.bic}</p>
        <Button type="button" variant="ghost" size="sm" onClick={() => setAccount(null)}>
          <EyeOff className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          {t("hide")}
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={state === "loading"}
        onClick={() => void reveal()}
      >
        <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden />
        {t("show")}
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">
        {state === "missing" ? t("missing") : state === "failed" ? t("failed") : t("logged")}
      </p>
    </div>
  );
}
