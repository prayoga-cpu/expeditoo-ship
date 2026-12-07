"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import Link from "next/link";
import { Search, MessageSquare, MapPin, X, ListFilter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { MessageRow } from "./MessageRow";
import { ConversationFilterBar } from "./ConversationFilters";
import { useConversationFilter } from "../hooks/useConversationFilter";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import type { ListingChip, Message } from "../types";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Pure UI component for displaying messages list
 * Follows Single Responsibility Principle - only handles presentation
 * Business logic handled by useMessages hook in page
 */
interface MessagesProps {
  messages: Message[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onDeleteConversation?: (id: string) => void;
  isLoading?: boolean;
  /** The inbox could not be read: said so, with a retry, never « no messages ». */
  isError?: boolean;
  onRetry?: () => void;
  basePath?: string;
  /** Jobs offered as one-tap filters under the search box (§D5). */
  listingChips?: ListingChip[];
  listingFilter?: string | null;
  onListingFilterChange?: (listingId: string | null) => void;
}

export function Messages({
  messages,
  searchQuery,
  onSearchChange,
  onDeleteConversation,
  isLoading = false,
  isError = false,
  onRetry,
  basePath = "/messages",
  listingChips = [],
  listingFilter = null,
  onListingFilterChange,
}: MessagesProps) {
  const t = useTranslations("messages");
  const next = useTranslations("common.nextSteps");
  const picked = listingChips.find((chip) => chip.id === listingFilter) ?? null;
  // The state-of-the-job filter lives in the URL (`?filter=`), so this reads
  // the same value the list hook fetched with (#26).
  const { filter: stateFilter, setFilter: setStateFilter } = useConversationFilter();

  if (isLoading) {
    const isDriver = basePath.includes("/driver");
    return (
      <PageLoader
        className={cn(isDriver && "xl:min-h-[100vh]")}
      />
    );
  }

  if (isError && onRetry) {
    return <LoadErrorState variant="page" onRetry={onRetry} />;
  }

  // Where a first conversation starts, from either shell (§5).
  const isDriverShell = basePath.includes("/driver");

  return (
    <div className="h-full flex flex-col   mx-auto w-full">
      {/* Header. On a phone it spans the screen like the rows under it
          (RowList), so its line meets theirs and nothing scrolls past it at
          the sides; `z-10` keeps the rows' avatars and swipe layers (each a
          stacking context) under it while they scroll. */}
      <div className="pb-4 border-b border-border sticky top-0 bg-background/95 backdrop-blur max-sm:-mx-2 max-sm:px-2 max-sm:z-10">
        <div className="hidden md:flex items-center justify-between mb-4">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">
            {t("title")}
          </h1>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
          {/* 16px on a phone, where iOS zooms the page on focus under it. */}
          <Input
            type="text"
            placeholder={t("search")}
            className="pl-12 h-10 rounded-full text-sm max-sm:text-base"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <div className="mt-3">
          <ConversationFilterBar />
        </div>
        {listingChips.length > 0 && onListingFilterChange ? (
          <div className="mt-2 space-y-1.5">
            <p className="text-xs text-muted-foreground">{t("chips.label")}</p>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {listingChips.map((chip) => {
                const active = chip.id === listingFilter;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    title={chip.title}
                    onClick={() => onListingFilterChange(active ? null : chip.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card text-foreground hover:border-primary/40"
                    )}
                  >
                    <MapPin className="h-3 w-3" aria-hidden />
                    {chip.route}
                    {active ? <X className="h-3 w-3" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Messages List. `<main>` scrolls it (this box has no height of its
          own), so on a phone it does not clip: the rows reach past it to the
          screen's edges (RowList). */}
      <div className="flex-1 overflow-y-auto flex flex-col max-sm:overflow-visible">
        {messages.length > 0 ? (
          // Already rows; on a phone they also reach the screen's edges
          // (RowList), with the avatar 12px in.
          <RowList>
            {messages.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                onDelete={onDeleteConversation}
                basePath={basePath}
              />
            ))}
          </RowList>
        ) : stateFilter !== "all" ? (
          // Nothing in this state — which is not « no messages ». Asked first:
          // with a job picked as well, « no conversation on this route yet »
          // could be untrue, the thread merely sitting under another chip.
          <CenteredEmptyState
            variant="page"
            icon={ListFilter}
            title={t("tabs.emptyTitle", { filter: t(`tabs.${stateFilter}`) })}
            description={t("tabs.emptyDescription")}
          >
            <Button variant="outline" onClick={() => setStateFilter("all")}>
              {/* Names the chip it returns to, so it agrees with « Tous »
                  whatever the chip is called (U7). */}
              {t("tabs.showAll", { all: t("tabs.all") })}
            </Button>
          </CenteredEmptyState>
        ) : picked ? (
          // A job picked from the chips with no thread yet: say so, and on the
          // viewer's own request offer the carriers already on that route.
          <CenteredEmptyState
            variant="page"
            icon={MapPin}
            title={t("chips.emptyTitle", { route: picked.route })}
            description={
              picked.own ? t("chips.emptyOwn") : t("chips.emptyOther")
            }
          >
            <Button asChild variant="outline">
              <Link
                href={
                  picked.own
                    ? `/listing/${picked.id}?tab=carriers`
                    : `/listing/${picked.id}`
                }
              >
                {picked.own ? t("chips.findCarriers") : t("chips.openListing")}
              </Link>
            </Button>
          </CenteredEmptyState>
        ) : (
          <CenteredEmptyState
            variant="page"
            icon={MessageSquare}
            title={t("empty.title")}
            description={t("empty.description")}
          >
            <Button asChild variant="outline">
              <Link href={isDriverShell ? "/expedion" : "/listings/me"}>
                {isDriverShell ? next("findJobs") : next("myRequests")}
              </Link>
            </Button>
          </CenteredEmptyState>
        )}
      </div>
    </div>
  );
}
