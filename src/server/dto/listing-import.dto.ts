import { z } from "zod";

import { MAX_IMPORT_BYTES } from "@/lib/listing-import";

/** A CSV as text; the service checks its size in bytes and its row count. */
export const importFileSchema = z.object({
  csv: z.string().min(1).max(MAX_IMPORT_BYTES * 2),
});

export type ImportFileInput = z.infer<typeof importFileSchema>;
