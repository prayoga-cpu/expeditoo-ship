"use client";

import { IllustrationImage } from "@/components/ui/illustration-image";
import { JobPhotos } from "./JobPhotos";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import {
  ChevronLeft,
  Package,
  MapPin,
  CalendarClock,
  Inbox,
  AlertTriangle,
  HandHelping,
  RotateCcw,
  ShieldCheck,
  Shield,
  PackageOpen,
  SearchX,
  Truck,
  Building2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RowList } from "@/components/ui/row-list";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { hasNoPackaging } from "@/lib/cargo-packaging";
import { ApiError } from "@/lib/fetcher";
import { AcceptPaymentDialog } from "@/features/app/offers/ui/AcceptPaymentDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { PageLoader } from "@/components/ui/page-loader";
import { useJobDetail, useJobOffers, useAcceptOffer } from "../hooks/useJobDetail";
import { useAcceptReturn } from "@/features/app/offers/hooks/useAcceptReturn";
import { useListingCarriers } from "../hooks/useListingCarriers";
import { useEndpointText } from "../hooks/useEndpointText";
import { useTimingNotes } from "../hooks/useTimingNotes";
import { JobBidSection } from "./JobBidSection";
import { ListingReference } from "./ListingReference";
import { AvailableCarriersPanel } from "./AvailableCarriersPanel";
import { AvailabilityLine } from "./AvailabilityLine";
import { OfferCard } from "./OfferCard";
import { BookingSummary } from "./BookingSummary";
import { DraftActions } from "./DraftActions";
import { RequestActions } from "./RequestActions";
import { STATUS_TONE, awaitsChoice, displayStatus } from "../statusTone";
import { UrgencyBadge } from "./UrgencyBadge";
import type { Job } from "../types";
import type { RoutePins } from "./JobRouteMap";

// MapLibre is heavy and browser-only: it loads after the page, never on the server.
const JobRouteMap = dynamic(() => import("./JobRouteMap").then((m) => m.JobRouteMap), {
  ssr: false,
  loading: () => <div className="bg-muted h-full w-full animate-pulse" />,
});

/** The two pins a map needs, or null when the job was typed in with no pin. */
export function routePinsOf(job: Job): RoutePins | null {
  const { pickupLat, pickupLng, dropoffLat, dropoffLng } = job;
  if (pickupLat === null || pickupLng === null || dropoffLat === null || dropoffLng === null) {
    return null;
  }
  return {
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
    pickupCity: job.pickupCity,
    dropoffCity: job.dropoffCity,
  };
}

interface JobDetailProps {
  listingId: string;
  /** Null when signed out; drives whether offers are visible at all. */
  viewerId: string | null;
  /**
   * Viewer holds `operator` or `admin`. Escalated Expedion jobs belong to a
   * system account nobody signs into, so without this nobody could ever award
   * one. Mirrors the rule in offersService.acceptOffer exactly — including its
   * restriction to Expedion-origin jobs — so the UI never offers an award the
   * service will refuse.
   */
  isOperator?: boolean;
}

type JobTab = "details" | "carriers";

const euros = formatCurrency;

/**
 * The tab lives in the URL rather than in state so a reload, a back button and
 * a shared link all land where the reader was — the pattern MyRequestsScreen
 * set. `useSearchParams` is why page.tsx must hold a Suspense boundary.
 */
function useJobTab(listingId: string) {
  const router = useRouter();
  const params = useSearchParams();

  const tab: JobTab = params.get("tab") === "carriers" ? "carriers" : "details";

  const select = (next: string) => {
    const query = new URLSearchParams(params.toString());
    query.set("tab", next);
    router.replace(`/listing/${listingId}?${query.toString()}`, {
      scroll: false,
    });
  };

  return { tab, select };
}

export function JobDetail({
  listingId,
  viewerId,
  isOperator = false,
}: JobDetailProps) {
  const { data: job, error, isFetching, refetch } = useJobDetail(listingId);

  const isShipper = viewerId !== null && job?.shipperId === viewerId;
  const canAward = isOperator && job?.origin === "expedion";

  // Accepting an offer and seeing the carrier tab answer the same question -
  // may this viewer act on a job that is still open (carriers_on_route_spec
  // §5.2) - so the rule is written once and read twice.
  const canAct = (isShipper || canAward) && job?.status === "open";

  // A direct request is the requester's to award, so the operator recommends
  // and the requester negotiates (client_feedback_2026_10_29_spec.md §B1, §B6).
  const directOpen = job?.origin === "direct" && job?.status === "open";
  const negotiation = {
    canPropose: isOperator && directOpen,
    canCounter: isShipper && directOpen && !job?.isFixedPrice,
  };

  // react-query dedupes this with the panel's own read, so the badge costs no
  // second request; `enabled` is what keeps it from firing at all for a viewer
  // who never sees the tab.
  const { data: carriers } = useListingCarriers(listingId, canAct);

  // Never a loader forever (CLAUDE.md gotcha 9), and « introuvable » only when
  // the server says so: a dropped connection or a 500 is a failed load, with a
  // retry. A copy on screen stays when a later read fails for another reason.
  if (isGone(error)) return <JobNotFound />;
  if (!job && error && !isFetching) return <JobLoadFailed onRetry={() => void refetch()} />;
  if (!job) return <PageLoader />;

  const details = (
    <JobDetailsTab
      job={job}
      listingId={listingId}
      viewerId={viewerId}
      canAccept={canAct}
      negotiation={negotiation}
    />
  );

  const pins = routePinsOf(job);

  return (
    <div
      className={cn(
        "mx-auto w-full p-0 sm:p-6",
        // The mission on the left, its route on the right (ticket #NCBCGEFJ);
        // a job with no pin keeps the single column it always had.
        pins ? "max-w-3xl lg:max-w-6xl" : "max-w-3xl"
      )}
    >
      {/* A direct child of the page, not of a tab: a sticky element only
          sticks while its parent is on screen. */}
      <JobIdentityBar job={job} back={isShipper ? "requests" : "board"} />
      <div
        className={cn(
          "pt-4",
          pins && "lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-6"
        )}
      >
        {/* One map, placed above the details on a phone and beside them from
            `lg`: ordering moves it, so it is never rendered twice. */}
        {pins && (
          <div
            data-testid="job-route-map"
            className="mb-3 h-44 sm:h-56 lg:sticky lg:top-24 lg:order-last lg:mb-0 lg:h-[calc(100vh-10rem)] lg:min-h-96"
          >
            <JobRouteMap pins={pins} className="h-full w-full" />
          </div>
        )}
        <div className="min-w-0">
          {canAct ? (
            <JobTabs listingId={listingId} total={carriers?.total ?? 0}>
              {details}
            </JobTabs>
          ) : (
            details
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The two-tab strip, rendered only for someone who may act on this job. A
 * viewer who may not gets today's page with no strip at all rather than a
 * disabled one, because there is nothing behind it for them.
 */
function JobTabs({
  listingId,
  total,
  children,
}: {
  listingId: string;
  total: number;
  children: ReactNode;
}) {
  const t = useTranslations("myJobs.detail");
  const tCarriers = useTranslations("myJobs.carriers");
  const { tab, select } = useJobTab(listingId);

  return (
    <Tabs value={tab} onValueChange={select}>
      <TabsList className="w-full md:w-auto">
        <TabsTrigger value="details" className="flex-1 md:flex-none">
          {t("tab")}
        </TabsTrigger>
        <TabsTrigger value="carriers" className="flex-1 md:flex-none">
          {tCarriers("tab")}
          {total > 0 && (
            <Badge variant="secondary" className="ml-1.5 font-mono">
              {total}
            </Badge>
          )}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="details" className="pt-4">
        {children}
      </TabsContent>

      <TabsContent value="carriers" className="pt-4">
        <AvailableCarriersPanel listingId={listingId} />
      </TabsContent>
    </Tabs>
  );
}

/** Today's page, unchanged in behaviour - now one of two tabs. */
function JobDetailsTab({
  job,
  listingId,
  viewerId,
  canAccept,
  negotiation,
}: {
  job: Job;
  listingId: string;
  viewerId: string | null;
  canAccept: boolean;
  negotiation: Negotiation;
}) {
  // Only its author can open a request not yet live (`getListing`), and
  // nobody has bid on it: what it needs is a way to finish it, not an empty
  // offers section saying carriers have been told (draft_requests_spec.md §1).
  const unpublished = job.status === "draft" || job.status === "scheduled";
  // Live or done, the owner can still change, call off or repost it
  // (no_dead_ends_spec.md §2–3); a draft has its own actions in the banner.
  const isOwner = viewerId !== null && job.shipperId === viewerId;
  // Held here so the accept dialog can open the same « Modifier » confirmation
  // when it is refused for an address it cannot place (§1).
  const [confirming, setConfirming] = useState<"edit" | "cancel" | null>(null);
  const canEdit = isOwner && job.origin === "direct" && job.status === "open";

  return (
    <div className="space-y-3 sm:space-y-6">
      <JobHeader job={job} />
      {unpublished && <DraftBanner job={job} />}
      {isOwner && !unpublished && (
        <RequestActions job={job} confirming={confirming} onConfirmingChange={setConfirming} />
      )}
      <JobRoute job={job} canEdit={canEdit} />
      <JobLoad job={job} />
      {!unpublished && (
        <>
          <JobOffers
            job={job}
            listingId={listingId}
            canAccept={canAccept}
            negotiation={negotiation}
            onEditRequest={canEdit ? () => setConfirming("edit") : undefined}
          />
          <JobBidSection job={job} viewerId={viewerId} />
        </>
      )}
    </div>
  );
}

function DraftBanner({ job }: { job: Job }) {
  const t = useTranslations("myJobs.draft");
  const format = useFormatter();
  const router = useRouter();
  const scheduled = job.status === "scheduled";
  const datesPassed = !scheduled && new Date(job.pickupUntil) < new Date();

  return (
    <Card className="gap-0 space-y-3 border-primary/30 bg-primary/5 p-3 sm:p-4">
      <p className="text-sm">
        {scheduled && job.scheduledPublishAt
          ? t("bannerScheduled", {
              date: format.dateTime(new Date(job.scheduledPublishAt), {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            })
          : t("bannerDraft")}
      </p>
      {datesPassed && (
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
          {t("datesPassed")}
        </p>
      )}
      <DraftActions job={job} onDeleted={() => router.replace("/listings/me")} />
    </Card>
  );
}

function JobHeader({ job }: { job: Job }) {
  const t = useTranslations("myJobs.detail");
  // The seven job statuses are already named once, for /listings/me; a second
  // vocabulary would drift from it.
  const tStatus = useTranslations("myJobs.status");

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className={STATUS_TONE[displayStatus(job)]}>
          {tStatus(displayStatus(job))}
        </Badge>
        <UrgencyBadge job={job} />
        {awaitsChoice(job) && <Badge className="tone-warning">{t("awaitsChoice")}</Badge>}
        {job.jobKind === "moving" && (
          <Badge variant="outline" className="border-primary/40 text-primary">
            <Truck className="mr-1 h-3 w-3" />
            {t("moving")}
          </Badge>
        )}
        {job.reopenedAt && (
          <Badge variant="outline" className="border-warning/40 text-warning">
            <RotateCcw className="mr-1 h-3 w-3" />
            {t("reopened")}
          </Badge>
        )}
        {job.isFragile && (
          <Badge variant="outline">
            <AlertTriangle className="mr-1 h-3 w-3" />
            {t("fragile")}
          </Badge>
        )}
        {job.needsHelp && (
          <Badge variant="outline">
            <HandHelping className="mr-1 h-3 w-3" />
            {t("needsHelp")}
          </Badge>
        )}
        {job.packagingLevel && (
          <Badge variant="outline">
            <ShieldCheck className="mr-1 h-3 w-3" />
            {t(`packaging.${job.packagingLevel}`)}
          </Badge>
        )}
        {/* Work the carrier does on site, beside the state badge above —
            cargo_packaging_services_spec.md §5. */}
        {job.needsProtection && (
          <Badge variant="outline">
            <Shield className="mr-1 h-3 w-3" />
            {t("needsProtection")}
          </Badge>
        )}
        {job.needsPackaging && (
          <Badge variant="outline">
            <PackageOpen className="mr-1 h-3 w-3" />
            {t("needsPackaging")}
          </Badge>
        )}
        {/* The fifth answer of the form's « Emballage »: said, not left out
            (client_feedback_2026_10_31_spec.md §5). */}
        {hasNoPackaging(job) && (
          <Badge variant="outline">
            <Package className="mr-1 h-3 w-3" />
            {t("noPackaging")}
          </Badge>
        )}
      </div>

    </header>
  );
}

/**
 * Title, reference, requester and price, pinned to the top of the scrolling
 * page (client feedback 2026-10-21, §B4): the offers and the route are long,
 * and the operator comparing bids lost sight of what the job was and what it
 * pays. `sticky` against the shell's scrolling `<main>`; the negative margins
 * let its background run edge to edge over the page padding.
 *
 * The requester is named on a direct request only: an escalated job's owner
 * is the Expedion system account, which is nobody's name. The name is the
 * `shipper` party every audience of the view already receives.
 *
 * The title wraps to two lines rather than ending on « … » — on an iPad the
 * one truncated line was all the requester had to recognise their request by
 * (2.91.0 #37) — and one small line under it says where and when: the two
 * towns and the pickup dates, which every audience of the view reads. It
 * wraps too, rather than hiding the dates behind a long town name.
 */
function JobIdentityBar({ job, back }: { job: Job; back: "requests" | "board" }) {
  const t = useTranslations("myJobs.detail");
  const format = useFormatter();
  const requester = job.origin === "direct" ? job.shipper?.name : null;
  const pickupDates = format.dateTimeRange(
    new Date(job.pickupFrom),
    new Date(job.pickupUntil),
    { day: "numeric", month: "short" }
  );

  return (
    <div
      data-testid="job-identity-bar"
      className="sticky top-0 z-20 -mx-2 border-b bg-background px-3 py-2 sm:-mx-6 sm:px-6 sm:py-2.5"
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* The way back to the list this job was opened from. The page had
            none: below `lg` there is no sidebar, and the bottom bar was hidden
            here, so a requester reading their published request could only
            leave with the browser's own button (STATUS K3, 2026-12-10). A
            32px target, the arrow alone. */}
        <Link
          href={back === "requests" ? "/listings/me" : "/expedion"}
          aria-label={t(back === "requests" ? "backToRequests" : "backToBoard")}
          data-testid="job-back"
          className="-ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </Link>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h1 className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight break-words sm:text-2xl">
            {job.title}
          </h1>
          <p
            data-testid="job-identity-route"
            className="flex flex-wrap gap-x-1.5 text-xs text-muted-foreground sm:text-sm"
          >
            <span className="font-medium text-foreground">
              {job.pickupCity} → {job.dropoffCity}
            </span>
            <span aria-hidden>·</span>
            <span>{t("pickupDates", { dates: pickupDates })}</span>
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <ListingReference reference={job.reference} copyable />
            {requester ? (
              <span className="text-xs text-muted-foreground">
                {t("requester", { name: requester })}
              </span>
            ) : null}
          </div>
        </div>
        <p className="shrink-0 pt-0.5 text-right font-mono text-base sm:text-lg font-semibold tabular-nums">
          {euros(job.budgetCents)}
          <span className="block text-[11px] font-normal text-muted-foreground">
            {job.isFixedPrice ? t("fixedPriceLabel") : t("budgetLabel")}
          </span>
        </p>
      </div>
    </div>
  );
}

function JobLoad({ job }: { job: Job }) {
  const t = useTranslations("myJobs.detail");
  const text = useEndpointText();

  if (job.jobKind === "moving") {
    return (
      <Card className="gap-0 space-y-3 p-3 sm:space-y-4 sm:p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Truck className="h-4 w-4 text-muted-foreground" />
          {t("moving")}
        </h2>
        <Separator className="hidden sm:block" />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
          <Detail
            label={t("moveSize")}
            value={text.moveSize(job.movingSurfaceM2, job.movingVolumeM3) ?? "—"}
          />
          {/* Derived from the size, never weighed: said as an estimate. */}
          <Detail
            label={t("estimatedWeight")}
            value={t("approxKg", { weight: job.weightKg })}
          />
        </dl>
        {job.photos && job.photos.length > 0 && <JobPhotos photos={job.photos} />}
        {job.description.trim() && (
          <p className="text-sm leading-relaxed text-foreground/80">
            {job.description}
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card className="gap-0 space-y-3 p-3 sm:space-y-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Package className="h-4 w-4 text-muted-foreground" />
        {t("load")}
      </h2>
      <Separator className="hidden sm:block" />
      {/* The requester's own photos come first and zoom; the illustration is
          only what stands in for a request that has none. */}
      {job.photos && job.photos.length > 0 ? (
        <JobPhotos photos={job.photos} />
      ) : (
        job.illustration && (
          <IllustrationImage kind={job.illustration} className="h-28 w-28 rounded-lg border" />
        )
      )}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        <Detail label={t("weight")} value={`${job.weightKg} kg`} />
        <Detail label={t("quantity")} value={String(job.quantity)} />
        {job.lengthCm && job.widthCm && job.heightCm && (
          <Detail
            label={t("dimensions")}
            value={`${job.lengthCm} × ${job.widthCm} × ${job.heightCm} cm`}
          />
        )}
        {job.accessHeightCm ? (
          <Detail label={t("accessHeight")} value={`${job.accessHeightCm} cm`} />
        ) : null}
      </dl>
      {/* Optional since 2.63.0, so an empty one draws nothing rather than a
          blank paragraph. */}
      {job.description.trim() && (
        <p className="text-sm leading-relaxed text-foreground/80">
          {job.description}
        </p>
      )}
    </Card>
  );
}

/** Who may recommend an offer (§B1) or send a price back (§B6). */
interface Negotiation {
  canPropose: boolean;
  canCounter: boolean;
}

function JobOffers({
  job,
  listingId,
  canAccept,
  negotiation,
  onEditRequest,
}: {
  job: Job;
  listingId: string;
  canAccept: boolean;
  negotiation: Negotiation;
  onEditRequest?: () => void;
}) {
  const t = useTranslations("myJobs.detail");
  const router = useRouter();
  const [sort, setSort] = useState("price_asc");
  // Back from PayPal: the dialog opens again on the offer it was paying for,
  // and finishes the award there (payment_alternatives_spec.md §3).
  const { resume, clear } = useAcceptReturn();
  // The offer being accepted, kept after the dialog closes so it can animate
  // out with its content rather than blanking first.
  const [accepting, setAccepting] = useState<{
    offerId: string;
    slotId?: string;
  } | null>(() => (resume ? { offerId: resume.offerId, slotId: resume.slotId } : null));
  const [dialogOpen, setDialogOpen] = useState(() => resume !== null);

  const { data: offers } = useJobOffers(listingId, sort);
  const acceptOffer = useAcceptOffer(listingId);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-semibold">
          {t("offers")}{" "}
          <span className="font-mono text-muted-foreground">
            ({job.offersCount})
          </span>
        </h2>

        {offers?.scope === "full" && offers.offers.length > 1 && (
          <OfferSort value={sort} onChange={setSort} />
        )}
      </div>

      <OfferSection
        offers={offers}
        job={job}
        canAccept={canAccept}
        negotiation={negotiation}
        isAccepting={acceptOffer.isPending}
        // Every accept goes through the dialog: it shows what will be debited
        // and takes the card, or confirms there is nothing to pay
        // (pay_at_accept_spec.md §2).
        onAccept={(offerId, slotId) => {
          setAccepting({ offerId, slotId });
          setDialogOpen(true);
        }}
      />

      {accepting && (
        <AcceptPaymentDialog
          key={`${accepting.offerId}:${accepting.slotId ?? ""}`}
          offerId={accepting.offerId}
          slotId={accepting.slotId}
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open && resume) clear();
          }}
          resume={resume?.offerId === accepting.offerId ? resume : undefined}
          allowWallet
          onConfirm={(paymentIntentId, payWith) =>
            acceptOffer.mutateAsync({ ...accepting, paymentIntentId, payWith })
          }
          nextSteps={{
            editRequest: onEditRequest,
            // The tab strip exists only for someone who may act (JobTabs).
            carriers: canAccept
              ? () => router.replace(`/listing/${listingId}?tab=carriers`, { scroll: false })
              : undefined,
          }}
          booking={(() => {
            const offer =
              offers?.scope === "full"
                ? offers.offers.find((o) => o.id === accepting.offerId)
                : undefined;
            return offer ? (
              <BookingSummary job={job} offer={offer} slotId={accepting.slotId} />
            ) : null;
          })()}
        />
      )}
    </section>
  );
}

function OfferSort({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const t = useTranslations("myJobs.detail");

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[180px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="price_asc">{t("sort.priceAsc")}</SelectItem>
        <SelectItem value="price_desc">{t("sort.priceDesc")}</SelectItem>
        <SelectItem value="rating_desc">{t("sort.ratingDesc")}</SelectItem>
        <SelectItem value="pickup_asc">{t("sort.pickupAsc")}</SelectItem>
        <SelectItem value="created_desc">{t("sort.createdDesc")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

function JobRoute({ job, canEdit }: { job: Job; canEdit: boolean }) {
  const t = useTranslations("myJobs.detail");
  const tSummary = useTranslations("myJobs.summary");
  const text = useEndpointText();
  const timing = useTimingNotes(job);

  return (
    <Card className="gap-0 space-y-3 p-3 sm:space-y-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        {t("route")}
      </h2>
      <Separator className="hidden sm:block" />

      {/* On a phone the two ends are two cards, one under the other, both
          whole. They were a sideways carousel (2026-10-21, §D3) whose second
          card showed as a cut-off edge: on an iPhone 15 Plus the client read
          the delivery address as broken (STATUS K4, 2026-12-10). From `sm`
          up they sit in two columns, as before. */}
      <div
        data-testid="route-endpoints"
        className="flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-4"
      >
        <EndpointSlide>
          <Endpoint
            title={t("pickup")}
            address={job.pickupAddress}
            canEdit={canEdit}
            city={text.town(job.pickupPostalCode, job.pickupCity, job.pickupCountry)}
            locationType={job.pickupLocationType}
            floor={text.floor(job.pickupFloor, job.pickupHasLift)}
            from={timing.pickup.from}
            until={timing.pickup.until}
            days={job.pickupDays}
            periods={job.pickupPeriods}
            hours={{ from: job.pickupTimeFrom, to: job.pickupTimeTo }}
          />
        </EndpointSlide>
        <EndpointSlide>
          <Endpoint
            title={t("dropoff")}
            address={job.dropoffAddress}
            canEdit={canEdit}
            city={text.town(job.dropoffPostalCode, job.dropoffCity, job.dropoffCountry)}
            locationType={job.dropoffLocationType}
            floor={text.floor(job.dropoffFloor, job.dropoffHasLift)}
            from={job.dropoffFrom}
            until={job.dropoffUntil}
            days={job.dropoffDays}
            periods={job.dropoffPeriods}
            hours={{ from: job.dropoffTimeFrom, to: job.dropoffTimeTo }}
          />
        </EndpointSlide>
      </div>

      {timing.dates && (
        <p className="text-sm text-muted-foreground">
          {tSummary("pickupDates", { dates: timing.dates })}
        </p>
      )}
      {timing.flexible === "both" && (
        <p className="text-sm text-muted-foreground">{t("flexibleDates")}</p>
      )}
      {(timing.flexible === "pickup" || timing.flexible === "dropoff") && (
        <p className="text-sm text-muted-foreground">
          {tSummary(timing.flexible === "pickup" ? "flexiblePickup" : "flexibleDropoff")}
        </p>
      )}
    </Card>
  );
}

/** One end of the route: a swipeable card on a phone, a plain column above. */
function EndpointSlide({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border bg-muted/30 p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
      {children}
    </div>
  );
}

/** Not there for this viewer: deleted, someone else's draft, or not theirs to see. */
const isGone = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 403);

function JobNotFound() {
  const t = useTranslations("myJobs.detail");
  return (
    <CenteredEmptyState
      variant="page"
      icon={SearchX}
      title={t("notFound")}
      description={t("notFoundDesc")}
    >
      <Button asChild variant="outline">
        <Link href="/home">{t("backHome")}</Link>
      </Button>
    </CenteredEmptyState>
  );
}

/** Any other failure: the request may well be there, so the way on is a retry. */
function JobLoadFailed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("myJobs.detail");
  return (
    <CenteredEmptyState
      variant="page"
      icon={AlertTriangle}
      title={t("loadError.title")}
      description={t("loadError.description")}
    >
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={onRetry}>
          {t("loadError.retry")}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/home">{t("backHome")}</Link>
        </Button>
      </div>
    </CenteredEmptyState>
  );
}

function Endpoint({
  title,
  address,
  canEdit,
  city,
  locationType,
  floor,
  from,
  until,
  days,
  periods,
  hours,
}: {
  title: string;
  /**
   * Three states, and they must not be merged: `undefined` is a street the
   * viewer's audience may not read; `""` is a street nobody typed (it is
   * optional since 2026-11-06); text is the street.
   */
  address?: string;
  /** The owner can still change an open direct request. */
  canEdit: boolean;
  city: string;
  locationType: string;
  /** « 3ᵉ étage · sans ascenseur »; null where none was given. */
  floor: string | null;
  from: string;
  until: string;
  days?: Job["pickupDays"];
  periods?: Job["pickupPeriods"];
  hours?: { from?: string | null; to?: string | null };
}) {
  // The /create form already names every location type; reusing its catalogue
  // keeps one vocabulary for the enum instead of two that can disagree.
  const tTypes = useTranslations("create.locationTypes");
  const tDetail = useTranslations("myJobs.detail");
  const locale = useLocale();
  const dateLocale = locale === "fr" ? fr : enUS;

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      {address === undefined ? (
        <p className="text-sm text-muted-foreground">{tDetail("addressHidden")}</p>
      ) : address.trim() === "" ? (
        <p className="text-sm text-muted-foreground">
          {tDetail(canEdit ? "addressMissingEditable" : "addressMissing")}
        </p>
      ) : (
        <p className="font-medium">{address}</p>
      )}
      <p className="text-sm text-muted-foreground">{city}</p>
      <Badge variant="outline" className="mt-1">
        {tTypes(locationType)}
      </Badge>
      {/* Collected since the form asked it, shown since 2.76.0 — the carrier
          prices the stairs (client_feedback_2026_10_31_spec.md §3). */}
      {floor && (
        <p className="flex items-center gap-1.5 text-sm">
          <Building2 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          {floor}
        </p>
      )}
      <p className="flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
        <CalendarClock className="h-3.5 w-3.5" />
        {format(new Date(from), "d MMM HH:mm", { locale: dateLocale })} –{" "}
        {format(new Date(until), "d MMM HH:mm", { locale: dateLocale })}
      </p>
      {/* Indented to sit under the dates, past the calendar icon. */}
      <AvailabilityLine
        days={days}
        periods={periods}
        hours={hours}
        className="block pl-5 text-sm text-muted-foreground"
      />
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

/** What a carrier - or anyone else without the full view - is told instead. */
function AggregateOffers({
  count,
  lowestPriceCents,
}: {
  count: number;
  lowestPriceCents: number | null;
}) {
  const t = useTranslations("myJobs.detail");

  return (
    <Card className="p-3 sm:p-5">
      <p className="text-sm text-muted-foreground">{t("bidCount", { count })}</p>
      {lowestPriceCents !== null && (
        <p className="mt-1 font-mono text-base sm:text-lg">
          {t("lowestFrom", { amount: euros(lowestPriceCents) })}
        </p>
      )}
    </Card>
  );
}

/**
 * Renders whichever view the API granted. The scopes are the service's
 * decision, not the component's - a non-participant is never sent the offers
 * to hide (offers_engine_spec.md §6).
 */
function OfferSection({
  offers,
  job,
  canAccept,
  negotiation,
  isAccepting,
  onAccept,
}: {
  offers: ReturnType<typeof useJobOffers>["data"];
  job: Job;
  canAccept: boolean;
  negotiation: Negotiation;
  isAccepting: boolean;
  onAccept: (offerId: string, slotId?: string) => void;
}) {
  const t = useTranslations("myJobs.detail");

  if (!offers) return null;

  if (offers.scope === "aggregate") {
    return (
      <AggregateOffers
        count={offers.offersCount}
        lowestPriceCents={offers.lowestPriceCents}
      />
    );
  }

  if (offers.offers.length === 0) {
    // Waiting is not the only move: the carriers who already drive this way
    // can be asked directly (no_dead_ends_spec.md §5).
    return (
      <CenteredEmptyState
        icon={Inbox}
        title={t("noOffers")}
        description={t("noOffersDesc")}
      >
        {canAccept && (
          <Button asChild variant="outline">
            <Link href={`/listing/${job.id}?tab=carriers`} scroll={false}>
              {t("noOffersCarriers")}
            </Link>
          </Button>
        )}
      </CenteredEmptyState>
    );
  }

  const lowest = Math.min(...offers.offers.map((o) => o.priceCents));

  return (
    // Rows edge to edge on a phone, cards from `sm` (RowList).
    <RowList className="space-y-3">
      {offers.offers.map((offer) => (
        <OfferCard
          key={offer.id}
          offer={offer}
          budgetCents={job.budgetCents}
          canAccept={canAccept}
          canPropose={negotiation.canPropose}
          canCounter={negotiation.canCounter}
          isAccepting={isAccepting}
          isLowest={offer.priceCents === lowest}
          onAccept={onAccept}
        />
      ))}
    </RowList>
  );
}
