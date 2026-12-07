"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, UserX } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { PageLoader } from "@/components/ui/page-loader";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { api, isRefusal } from "@/lib/fetcher";
import { shortName } from "@/lib/person-name";
import { initialsOf } from "@/features/app/messages/lib/initials";
import { Reviews } from "./Reviews";

/** What `GET /api/users/[id]` answers: the public half of an account. */
export interface CarrierCard {
  id: string;
  name: string;
  image: string | null;
  createdAt: string;
  roles: string[];
  isVerified: boolean;
}

/**
 * A carrier's reviews, opened from their offer (U9, client sheet of December:
 * « consulter les avis transporteur »). Read-only, and only for an account
 * that holds the carrier role — a requester's reviews are not on offer here.
 * The name is « Jean D. », as on the offer card it was opened from.
 */
export function CarrierProfile({ carrierId }: { carrierId: string }) {
  const t = useTranslations("profile.public");
  const format = useFormatter();
  const router = useRouter();
  const query = useQuery({
    queryKey: ["carrier-card", carrierId],
    queryFn: () => api.get<CarrierCard>(`/api/users/${carrierId}`),
    retry: (count, error) => !isRefusal(error) && count < 2,
  });

  if (query.isLoading) return <PageLoader />;

  const carrier = query.data;
  if (query.isError && !isRefusal(query.error)) {
    return <LoadErrorState variant="page" onRetry={() => void query.refetch()} />;
  }
  if (!carrier || !carrier.roles.includes("carrier")) {
    return (
      <CenteredEmptyState
        variant="page"
        icon={UserX}
        title={t("notFound")}
        description={t("notFoundDesc")}
      >
        <Button variant="outline" onClick={() => router.back()}>
          {t("goBack")}
        </Button>
      </CenteredEmptyState>
    );
  }

  const name = shortName({ name: carrier.name }) || carrier.name;
  const heading = (
    <div className="flex min-w-0 items-center gap-3">
      <Button
        variant="ghost"
        size="icon"
        className="-ml-2 shrink-0 rounded-full"
        onClick={() => router.back()}
        aria-label={t("back")}
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <Avatar className="h-10 w-10 shrink-0">
        <AvatarImage src={carrier.image ?? undefined} alt="" />
        <AvatarFallback>{initialsOf({ name: carrier.name })}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <h1 className="flex items-center gap-1.5 truncate text-xl font-semibold sm:text-2xl">
          {name}
          {carrier.isVerified && <VerifiedBadge size={16} />}
        </h1>
        <p className="text-xs text-muted-foreground">
          {t("carrier")} ·{" "}
          {t("joined", {
            date: format.dateTime(new Date(carrier.createdAt), {
              month: "long",
              year: "numeric",
            }),
          })}
        </p>
      </div>
    </div>
  );

  return <Reviews userId={carrier.id} heading={heading} shortAuthors />;
}
