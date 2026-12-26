import { z } from "zod";
import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";

const beforeSchema = z.object({ itemId: z.string(), sowPartialId: z.string(), partialVersion: z.number().int(), partialContentSnapshot: z.string(), partialPlaceholdersSnapshot: z.unknown() });
const afterSchema = z.object({ partialVersion: z.number().int(), agreementStatus: z.string() });

type Item = { id: string; sowPartialId: string; partialVersion: number };
type Entry = { action: string; at: Date; before: unknown; after: unknown };

// agreed: the copy the service had before. takenVersion, takenAt: the version of Setup it has now instead, and since when.
export type TakenScope = { agreed: Omit<z.infer<typeof beforeSchema>, "itemId">; takenVersion: number; takenAt: Date };

// The services of one agreement that may go back to the copy from before "Use this wording", by item. entries: its audit entries of taking and going back, oldest first. Not one that was taken
// on the draft of an agreement in effect now: that wording is what the client agreed to. None on a cancelled agreement.
export function takenScopesIn(status: string, entries: readonly Entry[], items: readonly Item[]): Map<string, TakenScope> {
  const found = new Map<string, TakenScope>();
  if (status !== "DRAFT" && status !== "EFFECTIVE") return found;
  for (const entry of entries) {
    const before = beforeSchema.safeParse(entry.before).data;
    const after = afterSchema.safeParse(entry.after).data;
    if (!before || !after) continue;
    const { itemId, ...agreed } = before;
    const item = items.find((one) => one.id === itemId);
    // The last entry of a service decides; another service or version put there since is no longer what was taken.
    if (entry.action === SCOPE_CHANGED && after.agreementStatus === status && item?.sowPartialId === agreed.sowPartialId && item.partialVersion === after.partialVersion) found.set(itemId, { agreed, takenVersion: after.partialVersion, takenAt: entry.at });
    else found.delete(itemId);
  }
  return found;
}
