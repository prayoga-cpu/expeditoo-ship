import { db } from "@/db";
import {
  carrierFileEvents,
  type InsertCarrierFileEvent,
} from "@/db/schema/carrier-file-events";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The only writer. The reads staff see are in `admin-user-activity.dal.ts`. */
export const carrierFileEventsDal = {
  async insert(data: InsertCarrierFileEvent, tx: Executor = db) {
    await tx.insert(carrierFileEvents).values(data);
  },
};
