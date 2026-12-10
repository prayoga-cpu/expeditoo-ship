import { z } from "zod";
import type { SavedMessage } from "@/db/schema/saved-messages";

/** docs/specs/saved_messages_spec.md §2. */
export const MAX_SAVED_MESSAGE_LENGTH = 1000;
export const SAVED_MESSAGE_LIMIT = 30;

/** What a client may send: the text, and nothing about whose it is. */
export const savedMessageInputSchema = z.object({
  body: z.string().trim().min(1).max(MAX_SAVED_MESSAGE_LENGTH),
});
export type SavedMessageInput = z.infer<typeof savedMessageInputSchema>;

/** The whole of what crosses the wire. */
export interface SavedMessageView {
  id: string;
  body: string;
}

export function toSavedMessageView(row: SavedMessage): SavedMessageView {
  return { id: row.id, body: row.body };
}
