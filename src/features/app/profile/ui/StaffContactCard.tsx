"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import { useLocale, useTranslations } from "next-intl";
import { IdCard } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InlineLoader } from "@/components/ui/page-loader";
import { useStaffContactDetails } from "../hooks/useContactDetails";
import { ContactSummary, SummaryRow } from "./ContactDetailsCard";
import type { StaffContactDetails } from "../api/contact.api";
import { carrierKindLabel, type CarrierKind } from "@/lib/carrier-kind";

/**
 * An account's « Coordonnées personnelles », for staff looking at it from the
 * admin panel (client_feedback_2026_10_spec.md §7b). Only the admin pages
 * mount it; the endpoint refuses anyone who is not admin or operator anyway.
 */
export function StaffContactCard({ userId }: { userId: string }) {
  const t = useTranslations("profile.contact");
  const { data, isLoading, isError, refetch } = useStaffContactDetails(userId, true);

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <IdCard className="h-5 w-5 text-primary" />
          {t("staffTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <InlineLoader size="md" className="h-16" />
        ) : isError || !data ? (
          <LoadErrorState variant="inline" title={t("loadError")} onRetry={() => void refetch()} />
        ) : (
          <div className="space-y-3">
            <ContactSummary details={data} />
            <ReachSummary details={data} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * How to reach the person, and where: the e-mail, the address, and the state
 * of the driver file (staff_contact_spec.md §2). The card showed names and
 * the account's own phone only, so a driver whose phone and address sat in
 * their file read « Non renseigné » to the team (client, 2026-12-11).
 */
function ReachSummary({ details }: { details: StaffContactDetails }) {
  const t = useTranslations("profile.contact");
  const tStatus = useTranslations("carrier.onboarding.status");
  const locale = useLocale();
  const file = details.driverFile;
  // The account's own phone is in the rows above. The file's is named here
  // only when it says something more.
  const filePhone = file?.phone && file.phone !== details.phone ? file.phone : null;

  return (
    <dl data-testid="staff-reach" className="grid gap-3 border-t pt-3 text-sm sm:grid-cols-2">
      <SummaryRow label={t("email")}>
        <a href={`mailto:${details.email}`} className="text-primary underline-offset-2 hover:underline">
          {details.email}
        </a>
      </SummaryRow>
      <SummaryRow label={t("address")}>
        {file?.address || details.savedAddress || t("notSet")}
      </SummaryRow>
      <SummaryRow label={t("driverFile")}>
        {file
          ? `${carrierKindLabel(file.kind as CarrierKind, locale)} · ${tStatus(file.status)}`
          : t("noDriverFile")}
      </SummaryRow>
      {filePhone && <SummaryRow label={t("driverFilePhone")}>{filePhone}</SummaryRow>}
    </dl>
  );
}
