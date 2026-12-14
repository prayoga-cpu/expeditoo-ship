import { nanoid } from "nanoid";
import { carrierFileEventsDal } from "@/server/dal/carrier-file-events.dal";
import type {
  CarrierFileChange,
  CarrierFileEventType,
} from "@/db/schema/carrier-file-events";

/**
 * The fields of a driver's file whose change the client wants on record
 * (C18, 13 Dec): company, SIRET, phone and address. Nothing else is diffed —
 * a bio edited twice is not an event.
 */
const TRACKED = [
  "companyName",
  "siret",
  "contactPhone",
  "addressLine",
  "postalCode",
  "city",
] as const;

type Tracked = Partial<Record<(typeof TRACKED)[number], string | null | undefined>>;

const clean = (value: string | null | undefined) => (value ?? "").trim() || null;

/** What changed between two versions of a file, in the tracked fields only. */
export function diffTracked(before: Tracked, after: Tracked): CarrierFileChange[] {
  return TRACKED.flatMap((field) => {
    const from = clean(before[field]);
    const to = clean(after[field]);
    return from === to ? [] : [{ field, from, to }];
  });
}

interface RecordInput {
  actorId?: string | null;
  reason?: string | null;
  changes?: CarrierFileChange[];
}

export const carrierFileHistory = {
  /**
   * Writes one event. It never throws: the history is a record of a
   * transition that already happened, and a failed write must not undo or
   * hide it — it is logged instead.
   */
  async record(carrierId: string, type: CarrierFileEventType, input: RecordInput = {}) {
    try {
      await carrierFileEventsDal.insert({
        id: nanoid(),
        carrierId,
        type,
        actorId: input.actorId ?? null,
        reason: input.reason ?? null,
        changes: input.changes ?? [],
      });
    } catch (error) {
      console.error("carrier file history write failed", { carrierId, type, error });
    }
  },

  /** Records `details_changed` only when a tracked field really moved. */
  async recordChanges(
    carrierId: string,
    before: Tracked,
    after: Tracked,
    actorId?: string | null
  ) {
    const changes = diffTracked(before, after);
    if (changes.length > 0) await this.record(carrierId, "details_changed", { actorId, changes });
  },
};
