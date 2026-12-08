import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FILING_MAX_ATTEMPTS } from "@/lib/sharepoint/sharepoint-constants";
import { filingAuditTarget } from "./filing-audit-target";

const WORN_OUT_NOTE = "The program stopped every time it tried to file this. Look in the folder: if the file is there, mark this as done; if not, press Retry.";

// A filing whose worker died on every try (so no failure was ever recorded) is held by an expired lease with all its tries used. Taking it over again would
// never end, so it goes to a person instead, with an audit entry. Safe to run again: only a row still held by that expired lease is changed. Returns how many.
export async function sendWornOutFilingsToReview(ctx: Ctx, now: Date): Promise<number> {
  const scoped = getScopedDb(ctx);
  const where = { status: "PROCESSING" as const, leaseExpiresAt: { lt: now }, attempts: { gte: FILING_MAX_ATTEMPTS } };
  const rows = await scoped.esigningSharePointFiling.findMany({ where, select: { id: true, claimToken: true, envelopeId: true, generatedDocumentId: true, documentTitleSnapshot: true } });
  let sent = 0;
  for (const row of rows) {
    await scoped.$transaction(async (tx) => {
      const changed = await tx.esigningSharePointFiling.updateMany({
        where: { ...where, id: row.id, claimToken: row.claimToken },
        data: { status: "REVIEW_REQUIRED", claimToken: null, leaseExpiresAt: null, lastError: WORN_OUT_NOTE, lastErrorCode: null },
      });
      if (changed.count !== 1) return;
      sent++;
      await writeAudit(tx, ctx, { action: "ESIGNING_SHAREPOINT_FILING_REVIEW", ...filingAuditTarget(row), summary: "SharePoint filing needs a person: " + row.documentTitleSnapshot + ". " + WORN_OUT_NOTE });
    });
  }
  return sent;
}
