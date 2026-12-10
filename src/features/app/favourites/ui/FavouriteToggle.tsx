"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FavouriteKind } from "../api/favourites.api";
import { useFavouriteToggle } from "../hooks/useFavourites";

/**
 * « Ajouter aux favoris » on a run, for the person on the other side of it
 * (favourites_spec.md §4). Absent while the answer is unknown and when the
 * person cannot be kept — an escalated job's owner, for one — rather than a
 * button that would only refuse.
 */
export function FavouriteToggle({ kind, userId }: { kind: FavouriteKind; userId: string }) {
  const t = useTranslations("favourites");
  const { status, add, remove } = useFavouriteToggle(kind, userId);

  const data = status.data;
  if (!data || (!data.canAdd && !data.favouriteId)) return null;

  const kept = data.favouriteId !== null;
  const busy = add.isPending || remove.isPending;

  const toggle = () => {
    if (data.favouriteId) {
      remove.mutate(data.favouriteId, {
        onSuccess: () => toast.success(t("removed")),
        onError: () => toast.error(t("failed")),
      });
      return;
    }
    add.mutate(undefined, {
      onSuccess: () => toast.success(t("added")),
      onError: () => toast.error(t("failed")),
    });
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      className="gap-2 self-start"
      onClick={toggle}
      disabled={busy}
      aria-pressed={kept}
    >
      <Star className={cn("h-4 w-4", kept && "fill-current text-primary")} />
      {t(kept ? "remove" : "add")}
    </Button>
  );
}
