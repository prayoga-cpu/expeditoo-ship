"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { favouritesApi, type FavouriteKind } from "../api/favourites.api";

export const favouriteKeys = {
  all: ["favourites"] as const,
  list: (kind: FavouriteKind) => ["favourites", "list", kind] as const,
  status: (kind: FavouriteKind, userId: string) => ["favourites", "status", kind, userId] as const,
};

/** My list of one kind. */
export function useFavourites(kind: FavouriteKind) {
  return useQuery({ queryKey: favouriteKeys.list(kind), queryFn: () => favouritesApi.list(kind) });
}

/** Whether I keep this person, and the two moves that change it. */
export function useFavouriteToggle(kind: FavouriteKind, userId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: favouriteKeys.all });

  const status = useQuery({
    queryKey: favouriteKeys.status(kind, userId),
    queryFn: () => favouritesApi.status(kind, userId),
  });
  const add = useMutation({ mutationFn: () => favouritesApi.add(kind, userId), onSuccess: refresh });
  const remove = useMutation({ mutationFn: favouritesApi.remove, onSuccess: refresh });

  return { status, add, remove };
}

/** Removing from the list itself. */
export function useRemoveFavourite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: favouritesApi.remove,
    onSuccess: () => client.invalidateQueries({ queryKey: favouriteKeys.all }),
  });
}
