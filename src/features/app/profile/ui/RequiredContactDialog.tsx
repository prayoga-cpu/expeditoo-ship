"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isValidPhoneNumber } from "libphonenumber-js/min";
import { toast } from "sonner";

import { signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import type { RequiredContactInput } from "../api/contact.api";
import { useCompleteRequiredContact, useRequiredContact } from "../hooks/useRequiredContact";

/**
 * The owner's rule of 2026-12-11: a phone and an address are required, and an
 * account that has not given them is asked before it goes on
 * (required_contact_spec.md §4). Mounted by the app shells, so it sits over
 * every page of the app; it cannot be dismissed, and the one way out other
 * than answering is to sign out — a blocking screen is not a dead end.
 *
 * Only what is missing is asked. Nothing shows while the question is loading
 * or if it fails: the dialog holds the whole app, so it never opens on a guess.
 */
export function RequiredContactDialog() {
  const t = useTranslations("profile.requiredContact");
  const { data } = useRequiredContact(true);
  const complete = useCompleteRequiredContact();

  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState({ street: "", zip: "", city: "", country: "" });
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  if (!data || data.complete) return null;
  const { missing } = data;

  const field = (key: keyof typeof address) => ({
    id: `required-${key}`,
    value: address[key],
    "aria-invalid": Boolean(errors[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setAddress((prev) => ({ ...prev, [key]: e.target.value })),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const country = address.country.trim() || t("countryDefault");
    const found = {
      phone: missing.phone && !isValidPhoneNumber(phone, "FR"),
      street: missing.address && address.street.trim().length < 3,
      zip: missing.address && address.zip.trim().length < 2,
      city: missing.address && address.city.trim().length < 1,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const input: RequiredContactInput = {};
    if (missing.phone) input.phone = phone;
    if (missing.address) {
      input.address = {
        street: address.street.trim(),
        zip: address.zip.trim(),
        city: address.city.trim(),
        country,
      };
    }
    complete.mutate(input, {
      onSuccess: () => toast.success(t("saved")),
      onError: () => toast.error(t("saveFailed")),
    });
  };

  const stay = (e: Event) => e.preventDefault();

  return (
    <Dialog open onOpenChange={() => undefined}>
      <DialogContent
        showCloseButton={false}
        onPointerDownOutside={stay}
        onInteractOutside={stay}
        onEscapeKeyDown={stay}
        className="max-h-[90dvh] overflow-y-auto"
        data-testid="required-contact"
      >
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3" noValidate>
          {missing.phone && (
            <div className="space-y-1.5">
              <Label htmlFor="required-phone">{t("phone")}</Label>
              <PhoneInput
                id="required-phone"
                value={phone}
                onChange={setPhone}
                placeholder={t("phonePlaceholder")}
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && <p className="text-xs text-destructive">{t("phoneInvalid")}</p>}
            </div>
          )}

          {missing.address && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="required-street">{t("street")}</Label>
                <Input {...field("street")} autoComplete="street-address" className="text-base" />
                {errors.street && <p className="text-xs text-destructive">{t("streetInvalid")}</p>}
              </div>
              <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="required-zip">{t("zip")}</Label>
                  <Input {...field("zip")} autoComplete="postal-code" className="text-base" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="required-city">{t("city")}</Label>
                  <Input {...field("city")} autoComplete="address-level2" className="text-base" />
                </div>
              </div>
              {(errors.zip || errors.city) && (
                <p className="text-xs text-destructive">{t("townInvalid")}</p>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="required-country">{t("country")}</Label>
                <Input
                  {...field("country")}
                  autoComplete="country-name"
                  placeholder={t("countryDefault")}
                  className="text-base"
                />
              </div>
            </>
          )}

          <p className="text-xs text-muted-foreground">{t("privacy")}</p>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => void signOut().then(() => window.location.assign("/"))}
            >
              {t("signOut")}
            </Button>
            <Button type="submit" disabled={complete.isPending} data-testid="required-contact-save">
              {complete.isPending ? t("saving") : t("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
