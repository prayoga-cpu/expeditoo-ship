import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { carriers } from "./carriers";
import { user } from "./users";

/**
 * What happened to a driver's file, in order (C18, approved by the client on
 * 13 Dec: « 6 YES »). Append-only: nothing in the app updates or deletes a
 * row, and a file that is removed takes its history with it.
 *
 * The person who acted is kept as a reference that is cleared, not cascaded:
 * an account closed in place stays named, and a purged one leaves the event.
 * `changes` holds `{ field, from, to }` for the few identity fields the client
 * named (company, SIRET, phone, address) and is empty for every other event.
 */
export const CARRIER_FILE_EVENT_TYPES = [
  "created",
  "submitted",
  "resubmitted",
  "withdrawn",
  "approved",
  "rejected",
  "suspended",
  "reinstated",
  "deregistered",
  "document_uploaded",
  "document_replaced",
  "details_changed",
  /** An admin or finance account read the bank account in full. */
  "bank_viewed",
] as const;
export type CarrierFileEventType = (typeof CARRIER_FILE_EVENT_TYPES)[number];

export interface CarrierFileChange {
  field: string;
  from: string | null;
  to: string | null;
}

export const carrierFileEvents = pgTable(
  "carrier_file_events",
  {
    id: text("id").primaryKey(),
    carrierId: text("carrier_id")
      .notNull()
      .references(() => carriers.id, { onDelete: "cascade" }),
    type: text("type").$type<CarrierFileEventType>().notNull(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    reason: text("reason"),
    changes: jsonb("changes").$type<CarrierFileChange[]>().default([]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("carrier_file_events_carrier_idx").on(table.carrierId, table.createdAt)]
);

export type CarrierFileEvent = typeof carrierFileEvents.$inferSelect;
export type InsertCarrierFileEvent = typeof carrierFileEvents.$inferInsert;
