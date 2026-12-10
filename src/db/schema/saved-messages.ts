import { index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./users";

/**
 * A person's own reusable messages (docs/specs/saved_messages_spec.md).
 *
 * Private drafting material: read by its owner and nobody else, staff
 * included. No relation is declared from `user`, so no `with: { … }` on a
 * joined account can carry it.
 *
 * `deleted_at` is a soft delete for one reason: a starter message is written
 * once per account (`starter_key`), and a starter someone deleted must not
 * come back the next time the list is read.
 */
export const savedMessages = pgTable(
  "saved_messages",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    starterKey: text("starter_key"),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("saved_messages_user_idx").on(table.userId),
    uniqueIndex("saved_messages_user_starter_uq").on(table.userId, table.starterKey),
  ]
);

export type SavedMessage = typeof savedMessages.$inferSelect;
export type InsertSavedMessage = typeof savedMessages.$inferInsert;
