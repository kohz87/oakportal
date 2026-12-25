import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCurrentSignings } from "./load-current-signings";

// Signed dates for a whole list of generated documents, without a query per document. Must match findSignedAt (and findSignedEnvelope):
// a completed envelope that signed the text the document has now gives its completion date; otherwise the document's
// own signedAt counts when it is after the last unlock. Documents with neither are left out of the map.
export async function loadSignedDates(
  ctx: Ctx,
  docs: readonly { id: string; signedAt: Date | null; unfinalizedAt: Date | null }[],
): Promise<Map<string, Date>> {
  const signed = new Map<string, Date>();
  if (docs.length === 0) return signed;
  if (!(await hasPermission(ctx, "esigning", "read"))) return signed;
  const signings = await loadCurrentSignings(ctx, docs);
  for (const doc of docs) {
    const own = doc.signedAt && (!doc.unfinalizedAt || doc.signedAt > doc.unfinalizedAt) ? doc.signedAt : null;
    const day = signings.get(doc.id)?.completedAt ?? own;
    if (day) signed.set(doc.id, day);
  }
  return signed;
}
