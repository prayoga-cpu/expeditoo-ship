"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  BadgeCheck,
  CircleCheck,
  CircleX,
  Clock,
  Send,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { REQUIRED_DOCUMENT_KINDS } from "@/lib/carrier-constants";
import { carrierKindLabel } from "@/lib/carrier-kind";
import { profileExtraRows } from "../lib/profile-extras";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageLoader } from "@/components/ui/page-loader";
import {
  useCarrierApplication,
  useSubmitApplication,
  useWithdrawApplication,
} from "../hooks/useCarrier";
import type { CarrierApplication } from "../api/carrier.api";
import { ApplicationStatusBanner } from "./ApplicationStatusBanner";
import { AvailabilitySection } from "./AvailabilitySection";
import { BankingSection } from "./BankingSection";
import { CarrierProfileForm } from "./CarrierProfileForm";
import { DocumentChecklist } from "./DocumentChecklist";

/** The whole onboarding funnel on one screen, switched by application status. */
export function CarrierApplicationScreen() {
  const { data: application, isLoading, isError, refetch } = useCarrierApplication();
  const t = useTranslations("carrier.application");

  if (isLoading) return <PageLoader />;

  // Read as « no application yet », a failure offered the blank form to a
  // driver whose file is already under review (no_dead_ends_spec.md §4).
  if (isError) return <LoadErrorState variant="page" onRetry={() => void refetch()} />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-0 sm:p-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {!application ? (
        <CarrierProfileForm application={null} />
      ) : (
        <ApplicationFunnel application={application} />
      )}
    </div>
  );
}

function ApplicationFunnel({ application }: { application: CarrierApplication }) {
  const { status } = application;
  // A deregistered driver may apply again, and is reviewed again (§REQ-02).
  const editable =
    status === "draft" || status === "rejected" || status === "deregistered";
  const locked = status === "submitted" || status === "under_review";
  const inHouse = application.kind === "private";

  return (
    <div className="space-y-6">
      <ApplicationStatusBanner application={application} />

      {editable ? (
        <CarrierProfileForm application={application} />
      ) : (
        <ApplicationSummary application={application} />
      )}

      {/* An in-house driver is not a company and is paid by Expeditop: no
          documents to collect, no bank account to keep (driver_types_spec.md §3). */}
      {!inHouse && (
        <DocumentChecklist documents={application.documents} canUpload={!locked} />
      )}

      {!locked && !inHouse && <BankingSection application={application} />}

      {editable && <SubmitSection application={application} />}
      {status === "submitted" && <WithdrawSection />}
      {(status === "submitted" || status === "under_review" || status === "approved") && (
        <TripsHint />
      )}
      {status === "approved" && <ApprovedActions />}
      {(status === "approved" || status === "suspended") && (
        <AvailabilitySection application={application} />
      )}
    </div>
  );
}

function ApplicationSummary({ application }: { application: CarrierApplication }) {
  const t = useTranslations("carrier.application.summary");
  const extras = useTranslations("carrier.application.extras");
  const languageNames = useTranslations("carrier.application.extras.languageNames");
  const locale = useLocale();

  const inHouse = application.kind === "private";
  const rows: [string, string][] = [
    [t("type"), carrierKindLabel(application.kind, locale)],
    ...(inHouse
      ? []
      : ([
          [t("company"), application.companyName],
          [t("siret"), application.siret ?? "—"],
        ] as [string, string][])),
    [t("phone"), application.contactPhone],
    [
      t("address"),
      `${application.addressLine}, ${application.postalCode} ${application.city}`,
    ],
    ...(application.bio ? ([[t("about"), application.bio]] as [string, string][]) : []),
    ...profileExtraRows(application, {
      t: (key, values) => extras(key, values),
      languageName: (code) => languageNames(code),
      formatEuros: (euros) => euros.toLocaleString(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }),
    }),
  ];

  return (
    <Card className="p-3 sm:p-6">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-line break-words text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/**
 * Documents, banking and a vehicle are no longer required to submit — the
 * company details form above is the whole gate. This just shows what is
 * still open, as a nudge to add later, and never blocks the button
 * (carrier_kyc_spec.md §3).
 */
function SubmitSection({ application }: { application: CarrierApplication }) {
  const t = useTranslations("carrier.application.checklist");
  const submit = useSubmitApplication();

  const present = new Set(application.documents.map((doc) => doc.kind));
  const inHouse = application.kind === "private";
  const items: { label: string; done: boolean }[] = [
    ...(inHouse
      ? []
      : [
          {
            label: t("documents"),
            done: REQUIRED_DOCUMENT_KINDS.every((kind) => present.has(kind)),
          },
          {
            label: t("banking"),
            done: Boolean(application.ibanLast4 && application.bicLast4),
          },
        ]),
    { label: t("vehicle"), done: application.vehicles.length > 0 },
  ];

  return (
    <Card className="gap-0 space-y-4 p-3 sm:p-6">
      <div>
        {/* An in-house driver never bids, and is told what happens after the
            button: a person at Expeditop validates the file, then an email. */}
        <h2 className="font-semibold">{inHouse ? t("inHouseTitle") : t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {inHouse ? t("inHouseDescription") : t("description")}
        </p>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-sm">
            {item.done ? (
              <CircleCheck className="h-4 w-4 shrink-0 text-success" />
            ) : (
              <CircleX className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className={item.done ? "" : "text-muted-foreground"}>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" asChild>
          <Link href="/carrier/fleet">
            <Truck className="mr-1.5 h-4 w-4" />
            {t("goToFleet")}
          </Link>
        </Button>
        <Button disabled={submit.isPending} onClick={() => submit.mutate()}>
          <Send className="mr-1.5 h-4 w-4" />
          {submit.isPending ? t("submitting") : t("submit")}
        </Button>
      </div>
    </Card>
  );
}

function WithdrawSection() {
  const t = useTranslations("carrier.application");
  const withdraw = useWithdrawApplication();

  return (
    <div className="flex justify-end">
      <Button
        variant="outline"
        disabled={withdraw.isPending}
        onClick={() => withdraw.mutate()}
      >
        {withdraw.isPending ? t("withdrawing") : t("withdraw")}
      </Button>
    </div>
  );
}

/**
 * After the file is sent the screen used to stop at its status. The client
 * asked (V17, 13 Dec) that the driver be told to keep their information up to
 * date and be sent to « Mes trajets », where the declared trips are what get
 * them alerted to matching requests.
 */
function TripsHint() {
  const t = useTranslations("carrier.application");

  return (
    <Card className="space-y-2 p-3 sm:p-6">
      <p className="text-sm font-medium">{t("updateHint")}</p>
      <p className="text-sm text-muted-foreground">{t("tripsHint")}</p>
      <Button asChild variant="outline">
        <Link href="/carrier/trips">{t("declareTrips")}</Link>
      </Button>
    </Card>
  );
}

function ApprovedActions() {
  const t = useTranslations("carrier.application");

  return (
    <div className="flex justify-end">
      <Button asChild>
        <Link href="/carrier/fleet">
          <Truck className="mr-1.5 h-4 w-4" />
          {t("manageFleet")}
        </Link>
      </Button>
    </div>
  );
}
