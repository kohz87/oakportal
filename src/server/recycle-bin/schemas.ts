import { z } from "zod";
import { DELETED_KINDS } from "./deleted-kinds";

export const deletedItemSchema = z.object({
  kind: z.enum(DELETED_KINDS),
  id: z.string().min(1).max(64),
});

export const restoreRecordSchema = z.object({
  id: z.string().min(1).max(64),
});
