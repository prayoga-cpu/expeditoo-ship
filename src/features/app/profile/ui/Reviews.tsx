"use client";

import { LoadErrorState } from "@/components/ui/load-error-state";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ReviewCard } from "./ReviewCard";
import { RatingStars } from "@/components/RatingStars";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useReviews } from "../hooks/useReviews";
import { PageLoader } from "@/components/ui/page-loader";
import { RowList } from "@/components/ui/row-list";
import type { ReviewTab } from "../types";
import { useTranslations } from "next-intl";

import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * `heading` replaces the page title — the carrier page (`/carriers/[id]`, U9)
 * titles it with the carrier rather than « Avis et évaluations » — and
 * `shortAuthors` prints each author as « Jean D. » there.
 */
export function Reviews({
  userId,
  heading,
  shortAuthors,
}: {
  userId?: string;
  heading?: ReactNode;
  shortAuthors?: boolean;
}) {
  const t = useTranslations("profile.reviews");
  const { reviews, stats, activeTab, setActiveTab, allReviews, isLoading, isError, retry } =
    useReviews(userId, { shortAuthors });
  
  const searchParams = useSearchParams();
  const showBackButton = searchParams.get("from") === "profile";
  const pathname = usePathname();
  const isDriver = pathname?.includes("/driver");

  if (isLoading) {
    return (
      <PageLoader
        className={cn(isDriver && "xl:min-h-[100vh]")}
      />
    );
  }

  if (isError) return <LoadErrorState variant="page" onRetry={retry} />;

  return (
    <div className="w-full mx-auto px-0 md:px-6 md:py-6 pb-24 md:pb-6">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm flex items-center gap-3 py-4 md:py-6 md:static md:bg-transparent -mx-2 px-3 md:mx-0 md:px-0 border-b md:border-b-0 border-border/40">
        {showBackButton && (
          <Link href="/profile">
            <Button variant="ghost" size="icon" className="rounded-lg">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
        )}
        {heading ?? (
          <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-foreground">
            {t("title")}
          </h1>
        )}
      </div>

      {/* Rating Summary */}
      <div className="bg-card rounded-xl border border-border p-4 md:p-6 mb-4 md:mb-6 mt-4">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          {/* Average Rating */}
          <div className="text-center md:text-left md:pr-6 md:border-r border-border">
            <div className="text-5xl md:text-4xl font-bold text-primary mb-2">
              {stats.average}
            </div>
            <RatingStars rating={Math.round(stats.average)} />
            <p className="text-xs text-muted-foreground mt-2">
              {t("summary.totalReviews", { count: stats.total })}
            </p>
          </div>

          {/* Rating Distribution */}
          <div className="flex-1">
            {[5, 4, 3, 2, 1].map((star) => (
              <div
                key={star}
                className="flex items-center gap-2 md:gap-3 text-xs mb-1.5"
              >
                <span className="w-5 text-muted-foreground font-medium">
                  {star}★
                </span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-warning transition-all duration-300"
                    style={{
                      width: `${stats.total > 0 ? (stats.distribution[star as keyof typeof stats.distribution] / stats.total) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="w-8 text-right text-muted-foreground font-medium">
                  {stats.distribution[star as keyof typeof stats.distribution]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs: the two sides of a delivery this person can be reviewed on —
          as the requester who posted it, or as the transporter who ran it.
          They take ~600px on one line, so a phone wraps them: on one line the
          third tab sat past the screen's edge, clipped and out of reach. */}
      <div className="mb-4 md:mb-6">
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as ReviewTab)}
        >
          <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-2 border-0 max-sm:flex-wrap">
            <TabsTrigger
              value="all"
              className="px-4 py-2.5 rounded-lg font-medium text-sm text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-primary/8 border border-transparent data-[state=active]:border-primary/20 transition-all duration-200 hover:bg-muted/50"
            >
              {t("tabs.all")}
              <Badge variant="outline" className="ml-2 text-xs">
                {stats.total}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="requester"
              className="px-4 py-2.5 rounded-lg font-medium text-sm text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-primary/8 border border-transparent data-[state=active]:border-primary/20 transition-all duration-200 hover:bg-muted/50"
            >
              {t("tabs.asRequester")}
              <Badge variant="outline" className="ml-2 text-xs">
                {allReviews.filter((r) => r.type === "requester").length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="carrier"
              className="px-4 py-2.5 rounded-lg font-medium text-sm text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-primary/8 border border-transparent data-[state=active]:border-primary/20 transition-all duration-200 hover:bg-muted/50"
            >
              {t("tabs.asCarrier")}
              <Badge variant="outline" className="ml-2 text-xs">
                {allReviews.filter((r) => r.type === "carrier").length}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Reviews List: rows edge to edge on a phone, cards from `sm` (RowList). */}
      {reviews.length > 0 ? (
        <RowList className="space-y-3 md:space-y-4">
          {reviews.map((review) => <ReviewCard key={review.id} {...review} />)}
        </RowList>
      ) : (
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground sm:text-base">
            {t("empty")}
          </p>
        </div>
      )}
    </div>
  );
}
