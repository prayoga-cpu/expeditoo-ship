import { nanoid } from "nanoid";
import { savedMessagesDal } from "@/server/dal/saved-messages.dal";
import { getUserById } from "@/server/dal/users.dal";
import {
  SAVED_MESSAGE_LIMIT,
  toSavedMessageView,
  type SavedMessageInput,
  type SavedMessageView,
} from "@/server/dto/saved-messages.dto";
import type { Viewer } from "@/server/services/shipment-access";

export class SavedMessageError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message?: string
  ) {
    super(message ?? code);
    this.name = "SavedMessageError";
  }
}

const err = (code: string, status: number) => new SavedMessageError(code, status);

/**
 * The ready-made messages an account starts with (spec §1). French, like every
 * text the server writes for a person. A key is written once per account and
 * never again, so editing or deleting a starter is final.
 */
const STARTERS_FOR_EVERYONE: Record<string, string> = {
  "requester.availability":
    "Bonjour, êtes-vous disponible pour ce transport aux dates indiquées ?",
  "requester.confirmPickup":
    "Bonjour, merci pour votre offre. Pouvez-vous me confirmer le jour et l'heure du retrait ?",
};

const STARTERS_FOR_CARRIERS: Record<string, string> = {
  "carrier.canTake":
    "Bonjour, je peux prendre en charge votre demande. Quelles sont vos disponibilités pour le retrait ?",
  "carrier.onMyRoute":
    "Bonjour, je fais ce trajet régulièrement et il me reste de la place. Je vous envoie mon offre.",
  "carrier.details":
    "Bonjour, pouvez-vous me préciser les dimensions et le poids de ce que vous souhaitez transporter ?",
};

const CARRIER_ROLES = new Set(["carrier", "driver"]);

/** Which starters this account is owed and has never received. */
async function missingStarters(userId: string): Promise<Record<string, string>> {
  const account = await getUserById(userId);
  const isCarrier = (account?.roles ?? []).some((r) => CARRIER_ROLES.has(r.role));
  const owed = { ...STARTERS_FOR_EVERYONE, ...(isCarrier ? STARTERS_FOR_CARRIERS : {}) };
  const had = new Set(await savedMessagesDal.starterKeys(userId));
  return Object.fromEntries(Object.entries(owed).filter(([key]) => !had.has(key)));
}

/**
 * A person's own reusable messages (docs/specs/saved_messages_spec.md).
 *
 * Every method is scoped to the viewer: there is no staff branch, because
 * nobody else reads this list. **It never sends anything** — it has no path to
 * the messages service, and must not grow one.
 */
export const savedMessagesService = {
  async list(viewer: Viewer): Promise<SavedMessageView[]> {
    const missing = await missingStarters(viewer.userId);
    await savedMessagesDal.createStarters(
      Object.entries(missing).map(([starterKey, body]) => ({
        id: nanoid(),
        userId: viewer.userId,
        body,
        starterKey,
      }))
    );
    const rows = await savedMessagesDal.listLive(viewer.userId);
    return rows.map(toSavedMessageView);
  },

  async create(input: SavedMessageInput, viewer: Viewer): Promise<SavedMessageView> {
    if ((await savedMessagesDal.countLive(viewer.userId)) >= SAVED_MESSAGE_LIMIT) {
      throw err("SAVED_MESSAGE_LIMIT", 409);
    }
    const row = await savedMessagesDal.create({
      id: nanoid(),
      userId: viewer.userId,
      body: input.body,
    });
    return toSavedMessageView(row);
  },

  async update(id: string, input: SavedMessageInput, viewer: Viewer): Promise<SavedMessageView> {
    const row = await savedMessagesDal.updateBody(id, viewer.userId, input.body);
    if (!row) throw err("SAVED_MESSAGE_NOT_FOUND", 404);
    return toSavedMessageView(row);
  },

  async remove(id: string, viewer: Viewer): Promise<{ id: string }> {
    const row = await savedMessagesDal.softDelete(id, viewer.userId);
    if (!row) throw err("SAVED_MESSAGE_NOT_FOUND", 404);
    return row;
  },
};
