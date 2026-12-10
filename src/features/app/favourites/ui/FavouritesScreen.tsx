"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { MessageCircle, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CenteredEmptyState } from "@/components/ui/centered-empty-state";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { InlineLoader } from "@/components/ui/page-loader";
import { startConversation } from "@/features/app/messages/api/conversations.api";
import { initialsOf } from "@/features/app/messages/lib/initials";
import type { FavouriteKind, FavouriteView } from "../api/favourites.api";
import { useFavourites, useRemoveFavourite } from "../hooks/useFavourites";

/**
 * « Mes favoris » (favourites_spec.md §4): the carriers a requester kept, and
 * the requesters a carrier kept, each with the towns of the runs done
 * together and a way to write to them.
 */
export function FavouritesScreen({ showRequesters }: { showRequesters: boolean }) {
  const t = useTranslations("favourites");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-0 pb-24 sm:p-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("title")}</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{t("intro")}</p>
      </header>

      <FavouriteList kind="carrier" />
      {showRequesters && <FavouriteList kind="requester" />}
    </div>
  );
}

function FavouriteList({ kind }: { kind: FavouriteKind }) {
  const t = useTranslations("favourites");
  const { data, isPending, isError, refetch } = useFavourites(kind);

  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold sm:text-lg">{t(`sections.${kind}`)}</h2>
      {isPending ? (
        <InlineLoader size="md" className="h-16" />
      ) : isError ? (
        <LoadErrorState
          variant="inline"
          onRetry={() => void refetch()}
          title={t("loadError")}
          back={{ href: "/profile", label: t("backToProfile") }}
        />
      ) : data.length === 0 ? (
        <CenteredEmptyState icon={Star} title={t(`empty.${kind}.title`)} description={t(`empty.${kind}.description`)}>
          <Button asChild variant="outline">
            <Link href={kind === "carrier" ? "/deliveries" : "/carrier/trips"}>
              {t(`empty.${kind}.cta`)}
            </Link>
          </Button>
        </CenteredEmptyState>
      ) : (
        <ul className="space-y-2">
          {data.map((favourite) => (
            <li key={favourite.id}>
              <FavouriteRow favourite={favourite} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FavouriteRow({ favourite }: { favourite: FavouriteView }) {
  const t = useTranslations("favourites");
  const router = useRouter();
  const remove = useRemoveFavourite();
  const contact = useMutation({
    mutationFn: () => startConversation(favourite.person.id),
    onSuccess: ({ conversationId }) => router.push(`/messages/${conversationId}`),
    onError: () => toast.error(t("contactFailed")),
  });

  return (
    <Card className="gap-2 p-3 sm:gap-3 sm:p-5">
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10">
          <AvatarImage src={favourite.person.image ?? undefined} />
          <AvatarFallback>{initialsOf(favourite.person)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{favourite.person.name}</p>
          <p className="text-xs text-muted-foreground">
            {t("jobsTogether", { count: favourite.jobsTogether })}
            {favourite.rating !== null && ` · ${t("rating", { rating: favourite.rating.toFixed(1) })}`}
          </p>
        </div>
      </div>

      {favourite.routes.length > 0 && (
        <ul className="space-y-0.5 text-xs text-muted-foreground">
          {favourite.routes.map((route) => (
            <li key={`${route.from}-${route.to}`}>
              {route.from} → {route.to}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          className="gap-2"
          onClick={() => contact.mutate()}
          disabled={contact.isPending}
        >
          <MessageCircle className="h-4 w-4" />
          {t("contact")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="gap-2"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(favourite.id, {
              onSuccess: () => toast.success(t("removed")),
              onError: () => toast.error(t("failed")),
            })
          }
        >
          <Trash2 className="h-4 w-4" />
          {t("remove")}
        </Button>
      </div>
    </Card>
  );
}
