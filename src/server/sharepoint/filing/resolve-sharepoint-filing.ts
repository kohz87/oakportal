import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { resolveFilingSchema } from "../schemas";
import { filingAuditTarget } from "./filing-audit-target";

// A person closes a filing that needs review or was given up, with a note on what was done (for example "Filed by hand"). The row stays as a record
// and leaves the status list; nothing is uploaded.
export async function resolveSharePointFiling(ctx: Ctx, input: unknown): Promise<void> {
  const { filingId, note } = parseOrThrow(resolveFilingSchema, input);
  await requirePermission(ctx, "esigning", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.esigningSharePointFiling.findFirst({ where: { id: filingId } });
    if (!row) throw new NotFoundError("Filing not found.");
    const moved = await tx.esigningSharePointFiling.updateMany({
      where: { id: filingId, status: { in: ["FAILED_PERMANENT", "REVIEW_REQUIRED"] }, resolvedAt: null },
      data: { resolvedAt: new Date(), resolvedById: ctx.userId, resolutionNote: note },
    });
    if (moved.count !== 1) throw new ConflictError("Only a filing that needs review or was given up can be resolved.");
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SHAREPOINT_FILING_RESOLVED",
      ...filingAuditTarget(row),
      summary: "Closed the SharePoint filing of " + row.documentTitleSnapshot + ": " + note,
    });
  });
}
