"use client";

import { useAuth } from "@/lib/auth-context";
import { FavouritesScreen } from "@/features/app/favourites/ui/FavouritesScreen";

/**
 * « Mes favoris » — docs/specs/favourites_spec.md §4. Everyone keeps
 * carriers; a carrier also keeps requesters. The API answers 401 without a
 * session, and the shell this page sits in already requires one.
 */
export default function FavouritesPage() {
  const roles = useAuth().user?.roles ?? [];
  return <FavouritesScreen showRequesters={roles.includes("carrier")} />;
}
