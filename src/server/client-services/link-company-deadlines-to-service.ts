import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTransactionClient } from "./apply-cycle-plan-diff";

// Names the service as the delivering service of open deadlines that had none (and no owning service), and projects the filing
// responsibility the way a staff choice would be recorded: the firm files it. A responsibility staff already set (source STAFF) or
// one that is already decided is kept. Only open rows change; dates, status and owner stay as they are. The audit row lists the
// ids with the values they had before. Returns the count.
export async function linkCompanyDeadlinesToService(tx: ScopedTransactionClient, ctx: Ctx, clientServiceId: string, deadlineIds: string[]): Promise<number> {
  if (deadlineIds.length === 0) return 0;
  const rows = await tx.deadlineOccurrence.findMany({
    where: { id: { in: deadlineIds }, status: "OPEN", clientServiceId: null, deliveryClientServiceId: null },
    select: { id: true, filingResponsibility: true, responsibilitySource: true, deliveryClientServiceId: true },
  });
  for (const row of rows) {
    const project = row.responsibilitySource !== "STAFF" && (row.filingResponsibility === null || row.filingResponsibility === "UNCONFIRMED");
    await tx.deadlineOccurrence.update({
      where: { id: row.id },
      data: { deliveryClientServiceId: clientServiceId, ...(project ? { filingResponsibility: "OAKCLOUD", responsibilitySource: "PROJECTED" } : {}) },
    });
  }
  if (rows.length > 0) {
    await writeAudit(tx, ctx, {
      action: "SERVICE_DEADLINES_LINKED",
      resource: "services",
      resourceId: clientServiceId,
      summary: "Linked " + rows.length + " existing deadline(s) to the service",
      before: { deadlines: rows.map((r) => ({ id: r.id, deliveryClientServiceId: r.deliveryClientServiceId, filingResponsibility: r.filingResponsibility, responsibilitySource: r.responsibilitySource })) },
      after: { linked: rows.length, deadlineIds: rows.map((r) => r.id) },
    });
  }
  return rows.length;
}
