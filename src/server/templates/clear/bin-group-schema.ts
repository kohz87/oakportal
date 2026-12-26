import { z } from "zod";

// What went to the recycle bin in one go, as its audit entry keeps it (after): the ids, and the one time they all have in the bin.
export const binGroupRecordSchema = z.object({ templateIds: z.array(z.string()), sectionIds: z.array(z.string()), deletedAt: z.iso.datetime() });
export type BinGroupRecord = z.infer<typeof binGroupRecordSchema>;

// The audit actions that hold one: records moved by hand, and a clearing.
export const BIN_GROUP_ACTIONS = ["TEMPLATES_BINNED", "TEMPLATES_CLEARED"] as const;
