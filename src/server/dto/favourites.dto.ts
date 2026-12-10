import { z } from "zod";
import { FAVOURITE_KINDS } from "@/db/schema/favourites";

// Favourites — docs/specs/favourites_spec.md

export const favouriteKindSchema = z.enum(FAVOURITE_KINDS);

export const addFavouriteSchema = z
  .object({ userId: z.string().min(1).max(64), kind: favouriteKindSchema })
  .strict();

export type AddFavouriteInput = z.infer<typeof addFavouriteSchema>;

/** How many trajets a row lists at most. */
export const FAVOURITE_ROUTES_SHOWN = 5;

/**
 * What the owner reads of someone they kept: a name, a face, a rating, and
 * the towns of the runs the two did together — nothing the owner did not
 * already see on those runs. No phone, no e-mail, no address.
 */
export interface FavouriteView {
  id: string;
  kind: (typeof FAVOURITE_KINDS)[number];
  person: { id: string; name: string; image: string | null };
  rating: number | null;
  ratingCount: number | null;
  jobsTogether: number;
  routes: { from: string; to: string }[];
}

/** Whether the viewer keeps this person already, and whether they may. */
export interface FavouriteStatus {
  favouriteId: string | null;
  canAdd: boolean;
}
