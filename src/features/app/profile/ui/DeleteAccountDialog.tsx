"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";

import { signOut } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth-context";
import { ApiError, api } from "@/lib/fetcher";
import { mailbox } from "@/lib/app-url";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Refusals the dialog can explain; anything else gets the generic line. */
const EXPLAINED = ["ACCOUNT_HAS_LIVE_RUNS", "CANNOT_DELETE_ADMIN", "CONFIRMATION_MISMATCH"];

/**
 * The owner deletes their own account (account_deletion_spec.md §3). It was a
 * `mailto:` to the team. The account's e-mail is typed to confirm, as in the
 * admin's dialog; a refusal says what to do instead.
 */
export function DeleteAccountDialog() {
  const t = useTranslations("settings.dangerZone");
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const remove = useMutation({
    mutationFn: () => api.delete<{ deleted: boolean }>("/api/users/me", { confirmEmail: typed }),
    // The session rows are gone with the account, but the browser still holds
    // the signed session cookie, which is trusted for five minutes without a
    // database read. Signing out clears it; then a full load, so no cached
    // page of the app is left on screen.
    onSuccess: async () => {
      await signOut().catch(() => undefined);
      window.location.assign("/?account=deleted");
    },
  });

  const email = user?.email ?? "";
  const matches = email !== "" && typed.trim().toLowerCase() === email.toLowerCase();
  const code = remove.error instanceof ApiError ? remove.error.code : null;
  // A refused write, not a failed read: the answer is what to do instead.
  const refused = remove.error != null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setTyped("");
          remove.reset();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" className="w-full rounded-lg font-medium">
          {t("deleteAccount")}
        </Button>
      </DialogTrigger>
      <DialogContent data-testid="delete-account">
        <DialogHeader>
          <DialogTitle>{t("deleteDialog.title")}</DialogTitle>
          <DialogDescription>{t("deleteDialog.description")}</DialogDescription>
        </DialogHeader>

        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t("deleteDialog.erased")}</li>
          <li>{t("deleteDialog.cancelled")}</li>
          <li>{t("deleteDialog.kept")}</li>
          <li>{t("deleteDialog.mail")}</li>
        </ul>

        <div className="space-y-1.5">
          <Label htmlFor="delete-account-email">{t("deleteDialog.prompt", { email })}</Label>
          <Input
            id="delete-account-email"
            type="email"
            autoComplete="off"
            className="text-base"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>

        {refused && (
          <div role="alert" className="space-y-2 text-sm text-destructive">
            <p>
              {code && EXPLAINED.includes(code)
                ? t(`deleteDialog.errors.${code}`)
                : t("deleteDialog.errors.generic", { support: mailbox("support") })}
            </p>
            {code === "ACCOUNT_HAS_LIVE_RUNS" && (
              <Button asChild variant="outline" size="sm">
                <Link href="/deliveries">{t("deleteDialog.seeRuns")}</Link>
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            {t("deleteDialog.cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!matches || remove.isPending}
            onClick={() => remove.mutate()}
            data-testid="delete-account-confirm"
          >
            {remove.isPending ? t("deleteDialog.deleting") : t("deleteDialog.delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
