import { api } from "@/lib/fetcher";
import type {
  FavouriteStatus,
  FavouriteView,
} from "@/server/dto/favourites.dto";

export type FavouriteKind = FavouriteView["kind"];
export type { FavouriteStatus, FavouriteView };

/** Favourites — docs/specs/favourites_spec.md */
export const favouritesApi = {
  list: (kind: FavouriteKind) => api.get<FavouriteView[]>(`/api/favourites?kind=${kind}`),
  status: (kind: FavouriteKind, userId: string) =>
    api.get<FavouriteStatus>(
      `/api/favourites?kind=${kind}&userId=${encodeURIComponent(userId)}`
    ),
  add: (kind: FavouriteKind, userId: string) =>
    api.post<FavouriteStatus>("/api/favourites", { kind, userId }),
  remove: (id: string) => api.delete<{ removed: boolean }>(`/api/favourites/${id}`),
};
