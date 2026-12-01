import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { SignedEnvelope } from "./find-signed-envelope";

// When the document was signed, as the person may see it: from the e-signing record, else the document's own signedAt column.
// Both need e-signing read, and a date from before the last unlock is out of date, so it is not shown.
export async function findSignedAt(
  ctx: Ctx,
  doc: { signedAt: Date | null; unfinalizedAt: Date | null },
  signed: SignedEnvelope | null,
): Promise<Date | null> {
  if (signed) return signed.completedAt;
  if (!doc.signedAt || !(await hasPermission(ctx, "esigning", "read"))) return null;
  if (doc.unfinalizedAt && doc.signedAt.getTime() <= doc.unfinalizedAt.getTime()) return null;
  return doc.signedAt;
}
