import { index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./users";

/**
 * People someone chose to keep (docs/specs/favourites_spec.md): a requester's
 * carriers (`kind = 'carrier'`), a carrier's requesters (`'requester'`).
 *
 * Private to its owner: the person kept is never told and never reads it.
 * No relation is declared from `user`, so no joined account can carry it.
 */
export const FAVOURITE_KINDS = ["carrier", "requester"] as const;
export type FavouriteKind = (typeof FAVOURITE_KINDS)[number];

export const favourites = pgTable(
  "favourites",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    favouriteUserId: text("favourite_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").$type<FavouriteKind>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("favourites_user_idx").on(table.userId),
    uniqueIndex("favourites_owner_person_kind_uq").on(
      table.userId,
      table.favouriteUserId,
      table.kind
    ),
  ]
);

export type Favourite = typeof favourites.$inferSelect;
