"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EMAIL_CODE_LENGTH, codeDigits } from "@/lib/email-code";
import { useSession } from "@/lib/auth-client";
import {
  changeEmailErrorKey,
  useConfirmEmailChange,
  useRequestEmailChange,
} from "../hooks/useChangeEmail";

/**
 * « Adresse e-mail » on `/profile` (V3, change_email_spec.md). Two steps in one
 * card: the new address, then the six digits its inbox received. The address
 * only changes when the code is typed; the old one is told by mail.
 */
export function ChangeEmailCard() {
  const t = useTranslations("profile.email");
  const { data } = useSession();
  const [step, setStep] = useState<"idle" | "address" | "code">("idle");
  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  const request = useRequestEmailChange();
  const confirm = useConfirmEmailChange();

  const close = () => {
    setStep("idle");
    setNewEmail("");
    setCode("");
  };

  const sendCode = (event: React.FormEvent) => {
    event.preventDefault();
    request.mutate(newEmail.trim(), {
      onSuccess: () => setStep("code"),
      onError: (error) => toast.error(t(changeEmailErrorKey(error))),
    });
  };

  const submitCode = (event: React.FormEvent) => {
    event.preventDefault();
    confirm.mutate(
      { newEmail: newEmail.trim().toLowerCase(), code },
      {
        onSuccess: () => {
          toast.success(t("done"));
          close();
        },
        onError: (error) => toast.error(t(changeEmailErrorKey(error))),
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Mail className="h-5 w-5 text-primary" />
          {t("title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="break-all text-sm font-medium">{data?.user?.email ?? ""}</p>

        {step === "idle" && (
          <Button variant="outline" size="sm" onClick={() => setStep("address")}>
            {t("change")}
          </Button>
        )}

        {step === "address" && (
          <form onSubmit={sendCode} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="new-email">{t("newLabel")}</Label>
              <Input
                id="new-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="text-base"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t("hint")}</p>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!newEmail.includes("@") || request.isPending}>
                {request.isPending ? t("sending") : t("sendCode")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={close}>
                {t("cancel")}
              </Button>
            </div>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={submitCode} className="space-y-3">
            <p className="text-sm text-muted-foreground">{t("codeSent", { email: newEmail.trim() })}</p>
            <div className="space-y-1">
              <Label htmlFor="email-change-code">{t("codeLabel")}</Label>
              <Input
                id="email-change-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={EMAIL_CODE_LENGTH + 1}
                className="text-base tracking-widest"
                value={code}
                onChange={(e) => setCode(codeDigits(e.target.value))}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={code.length !== EMAIL_CODE_LENGTH || confirm.isPending}>
                {confirm.isPending ? t("confirming") : t("confirm")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setStep("address")}>
                {t("back")}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
