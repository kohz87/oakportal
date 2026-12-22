import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isVersionNumber } from "@/server/templates/versions/is-version-number";

// One kept version of a live document with its text, or NotFoundError.
export async function getDocumentVersion(ctx: Ctx, documentId: string, number: number) {
  await requirePermission(ctx, "generation", "read");
  const row = !isVersionNumber(number) ? null : await getScopedDb(ctx).generatedDocumentVersion.findFirst({ where: { documentId, number, document: { deletedAt: null } } });
  if (!row) throw new NotFoundError("That version was not found.");
  return row;
}
