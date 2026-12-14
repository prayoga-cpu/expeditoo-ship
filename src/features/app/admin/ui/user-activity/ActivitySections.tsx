"use client";

import { usersHrefFor } from "@/lib/admin-access";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { FileClock, FileText, HandCoins, MessagesSquare, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/currency";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { InlineLoader } from "@/components/ui/page-loader";
import { format } from "date-fns";
import { enUS, fr } from "date-fns/locale";
import { useLocale } from "next-intl";
import {
  useUserFileHistory,
  useUserContacts,
  useUserConversations,
  useUserOffers,
  useUserRequests,
} from "../../hooks/useUserActivity";
import type {
  ActivityConversationView,
  ActivityOfferView,
  ActivityRequestView,
} from "../../api/user-activity.api";
import { PagedList } from "./PagedList";
import {
  ActivityRow,
  JobLine,
  ListingStatusBadge,
  OfferStatusBadge,
  OpenJobButton,
  useActivityDate,
} from "./parts";

export const activityHref = (userId: string, query = "") =>
  `/admin/users/${userId}/activity${query}`;


function RequestRow({ request }: { request: ActivityRequestView }) {
  const t = useTranslations("admin.userActivity");
  const date = useActivityDate();
  return (
    <ActivityRow action={<OpenJobButton jobId={request.id} />}>
      <JobLine job={request} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <ListingStatusBadge status={request.status} expiresAt={request.expiresAt} />
        <span>{t("pickupOn", { date: date(request.pickupFrom) })}</span>
        <span>{t("offersCount", { count: request.offersCount })}</span>
      </div>
    </ActivityRow>
  );
}

/** (1) The requests this account posted. */
export function RequestsSection({ userId }: { userId: string }) {
  const { user } = useAuth();
  const usersHref = usersHrefFor(user?.roles ?? []);
  const t = useTranslations("admin.userActivity.requests");
  return (
    <PagedList
      query={useUserRequests(userId)}
      itemsOf={(page) => page.items}
      renderItem={(request) => <RequestRow key={request.id} request={request} />}
      empty={{ icon: FileText, title: t("emptyTitle"), description: t("emptyDescription") }}
      emptyHref={usersHref}
      testId="activity-requests"
    />
  );
}

function OfferRow({ offer }: { offer: ActivityOfferView }) {
  const t = useTranslations("admin.userActivity");
  const date = useActivityDate();
  return (
    <ActivityRow action={<OpenJobButton jobId={offer.job.id} />}>
      <JobLine job={offer.job} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span className="font-mono font-semibold tabular-nums text-foreground">
          {formatCurrency(offer.priceCents)}
        </span>
        <OfferStatusBadge status={offer.status} />
        <span>{t("offeredOn", { date: date(offer.createdAt) })}</span>
      </div>
    </ActivityRow>
  );
}

/** (2) The offers this account made as a transporter. */
export function OffersSection({ userId }: { userId: string }) {
  const { user } = useAuth();
  const usersHref = usersHrefFor(user?.roles ?? []);
  const t = useTranslations("admin.userActivity.offers");
  return (
    <PagedList
      query={useUserOffers(userId)}
      itemsOf={(page) => page.items}
      renderItem={(offer) => <OfferRow key={offer.id} offer={offer} />}
      empty={{ icon: HandCoins, title: t("emptyTitle"), description: t("emptyDescription") }}
      emptyHref={usersHref}
      testId="activity-offers"
    />
  );
}

/** « Avec Jean Transport », « Support », or a party whose account is gone. */
export function useConversationTitle() {
  const t = useTranslations("admin.userActivity.conversations");
  return (conversation: ActivityConversationView) => {
    if (conversation.others.length > 0) {
      return t("with", { names: conversation.others.map((party) => party.name).join(", ") });
    }
    return conversation.type === "SUPPORT" ? t("support") : t("unknownParty");
  };
}

function ConversationRow({
  userId,
  conversation,
}: {
  userId: string;
  conversation: ActivityConversationView;
}) {
  const t = useTranslations("admin.userActivity.conversations");
  const date = useActivityDate();
  const title = useConversationTitle();
  const read = (
    <Button asChild variant="outline" size="sm">
      <Link href={activityHref(userId, `?conversation=${conversation.id}`)}>{t("read")}</Link>
    </Button>
  );

  return (
    <ActivityRow action={read}>
      <p className="font-medium text-foreground break-words">{title(conversation)}</p>
      {conversation.job ? (
        <JobLine job={conversation.job} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("noJob")}</p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>{t("messageCount", { count: conversation.messageCount })}</span>
        <span>
          {conversation.lastMessageAt
            ? t("lastMessage", { date: date(conversation.lastMessageAt, true) })
            : t("noMessage")}
        </span>
      </div>
    </ActivityRow>
  );
}

/** (3) The conversations this account is in. */
export function ConversationsSection({ userId }: { userId: string }) {
  const { user } = useAuth();
  const usersHref = usersHrefFor(user?.roles ?? []);
  const t = useTranslations("admin.userActivity.conversations");
  return (
    <PagedList
      query={useUserConversations(userId)}
      itemsOf={(page) => page.items}
      renderItem={(conversation) => (
        <ConversationRow key={conversation.id} userId={userId} conversation={conversation} />
      )}
      empty={{ icon: MessagesSquare, title: t("emptyTitle"), description: t("emptyDescription") }}
      emptyHref={usersHref}
      testId="activity-conversations"
    />
  );
}

/**
 * (4) The people this account talked with, busiest first (P3): per person,
 * the conversations they share, the requests those are about and the messages
 * in them. Each name opens that person's own activity. Read-only.
 */
export function ContactsSection({ userId }: { userId: string }) {
  const { user } = useAuth();
  const usersHref = usersHrefFor(user?.roles ?? []);
  const t = useTranslations("admin.userActivity.contacts");
  const { data, isPending, isError, refetch } = useUserContacts(userId);

  if (isPending) return <InlineLoader size="md" className="h-16" />;
  if (isError) {
    return (
      <LoadErrorState
        variant="inline"
        onRetry={() => void refetch()}
        title={t("loadError")}
        back={{ href: usersHref, label: t("backToUsers") }}
      />
    );
  }
  if (data.length === 0) {
    return (
      <CenteredEmptyState icon={Users} title={t("emptyTitle")} description={t("emptyDescription")}>
        <Button asChild variant="outline">
          <Link href={usersHref}>{t("backToUsers")}</Link>
        </Button>
      </CenteredEmptyState>
    );
  }

  return (
    <ul className="space-y-2" data-testid="activity-contacts">
      {data.map((contact) => (
        <li
          key={contact.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md border p-3"
        >
          <Link
            href={activityHref(contact.id)}
            className="min-w-0 truncate text-sm font-semibold text-foreground hover:underline"
          >
            {contact.name}
          </Link>
          <p className="text-xs text-muted-foreground">
            {t("line", {
              conversations: contact.conversations,
              jobs: contact.jobs,
              messages: contact.messages,
            })}
          </p>
        </li>
      ))}
    </ul>
  );
}

const FIELD_LABELS: Record<string, string> = {
  companyName: "company",
  siret: "siret",
  contactPhone: "phone",
  addressLine: "address",
  postalCode: "postalCode",
  city: "city",
};

/**
 * (5) What happened to this account's driver file, newest first (C18): who
 * sent it, who decided, what was replaced and what identity field moved from
 * what to what. Nothing is back-filled; the history starts the day it shipped.
 */
export function FileHistorySection({ userId }: { userId: string }) {
  const { user } = useAuth();
  const usersHref = usersHrefFor(user?.roles ?? []);
  const t = useTranslations("admin.userActivity.file");
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useUserFileHistory(userId);

  if (isPending) return <InlineLoader size="md" className="h-16" />;
  if (isError) {
    return (
      <LoadErrorState
        variant="inline"
        onRetry={() => void refetch()}
        title={t("loadError")}
        back={{ href: usersHref, label: t("backToUsers") }}
      />
    );
  }
  if (data.length === 0) {
    return (
      <CenteredEmptyState icon={FileClock} title={t("emptyTitle")} description={t("emptyDescription")}>
        <Button asChild variant="outline">
          <Link href={usersHref}>{t("backToUsers")}</Link>
        </Button>
      </CenteredEmptyState>
    );
  }

  return (
    <ul className="space-y-2" data-testid="activity-file-history">
      {data.map((event) => (
        <li key={event.id} className="space-y-1 rounded-md border p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
            <p className="text-sm font-semibold">
              {t.has(`types.${event.type}`) ? t(`types.${event.type}`) : event.type}
              {event.type.startsWith("document_") && event.reason
                ? ` · ${event.reason}`
                : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              {format(new Date(event.at), "PPp", { locale: locale.startsWith("en") ? enUS : fr })}
              {event.actor ? ` · ${event.actor.name}` : ""}
            </p>
          </div>
          {event.reason && !event.type.startsWith("document_") && (
            <p className="text-sm text-muted-foreground">{event.reason}</p>
          )}
          {event.changes.map((change) => (
            <p key={change.field} className="text-xs text-muted-foreground">
              {t("change", {
                field: t(`fields.${FIELD_LABELS[change.field] ?? change.field}`),
                from: change.from ?? t("empty"),
                to: change.to ?? t("empty"),
              })}
            </p>
          ))}
        </li>
      ))}
    </ul>
  );
}
