import type { EsigningSharePointDestinationKind, EsigningSharePointFilingStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface EnvelopeFilingRow {
  status: EsigningSharePointFilingStatus;
  destinationKind: EsigningSharePointDestinationKind;
  /** "Signed documents/2026" or "Ad hoc signing/2026". */
  relativePath: string | null;
}

// What became of one envelope's signed copies in SharePoint, from the filing rows themselves (the envelope's own "save to SharePoint" flag is not used:
// every completed envelope is filed while SharePoint is on). Filings a person already closed by hand count as done. For staff who can read e-signing.
export async function listEnvelopeFilings(ctx: Ctx, envelopeId: string): Promise<EnvelopeFilingRow[]> {
  await requirePermission(ctx, "esigning", "read");
  const rows = await getScopedDb(ctx).esigningSharePointFiling.findMany({
    where: { envelopeId },
    orderBy: { createdAt: "asc" },
    select: { status: true, destinationKind: true, intendedRelativePath: true, resolvedAt: true },
  });
  return rows.map((row) => ({ status: row.resolvedAt ? "COMPLETED" : row.status, destinationKind: row.destinationKind, relativePath: row.intendedRelativePath }));
}
