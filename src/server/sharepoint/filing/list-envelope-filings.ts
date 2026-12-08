import type { EsigningSharePointDestinationKind, EsigningSharePointFilingStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface EnvelopeFilingRow {
  status: EsigningSharePointFilingStatus;
  destinationKind: EsigningSharePointDestinationKind;
  /** "Signed documents/2026" or "Ad hoc signing/2026". */
  relativePath: string | null;
  /** A person closed it with "Mark as done" without the app filing it. */
  closedByHand: boolean;
  /** The name of the company folder it goes into now, when that link is known. */
  folderName: string | null;
}

// What became of one envelope's signed copies in SharePoint, from the filing rows themselves (the envelope's own "save to SharePoint" flag is not used:
// every completed envelope is filed while SharePoint is on). Filings a person closed by hand are told apart, as the note may say it was not filed at all. For staff who can read e-signing.
export async function listEnvelopeFilings(ctx: Ctx, envelopeId: string): Promise<EnvelopeFilingRow[]> {
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.esigningSharePointFiling.findMany({
    where: { envelopeId },
    orderBy: { createdAt: "asc" },
    select: { status: true, destinationKind: true, intendedRelativePath: true, intendedCompanyFolderId: true, resolvedAt: true },
  });
  const folderIds = rows.flatMap((row) => (row.intendedCompanyFolderId ? [row.intendedCompanyFolderId] : []));
  const links = folderIds.length === 0 ? [] : await scoped.companySharePointFolder.findMany({ where: { folderItemId: { in: folderIds } }, select: { folderItemId: true, folderName: true } });
  return rows.map((row) => ({
    status: row.status,
    destinationKind: row.destinationKind,
    relativePath: row.intendedRelativePath,
    closedByHand: row.resolvedAt !== null && row.status !== "COMPLETED",
    folderName: links.find((link) => link.folderItemId === row.intendedCompanyFolderId)?.folderName ?? null,
  }));
}
