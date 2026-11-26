import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { sgToday } from "@/lib/deadlines/sg-today";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { endServiceInTx, type EndableService } from "@/server/client-services/end-service-in-tx";
import { assertNoLiveEnvelope } from "./assert-no-live-envelope";
import { loadAgreementRow } from "./load-agreement-row";
import { terminateAgreementSchema } from "./schemas";

// Cancels an agreement. A draft is simply cancelled (and must not be out for signing). An effective agreement ends every
// service it started, today, and is cancelled, all in one transaction: if any service cannot be ended nothing changes
// (a service that starts after today is refused up front). Ended services are not reopened. Needs a signed-in person,
// because ending a service as an agent would only draft a proposal.
export async function terminateAgreement(
  ctx: Ctx,
  input: unknown,
): Promise<{ agreementId: string; endedServiceCount: number }> {
  const data = parseOrThrow(terminateAgreementSchema, input);
  await requirePermission(ctx, "billing", "update");
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can terminate an agreement.");
  const agreement = await loadAgreementRow(ctx, data.agreementId);
  if (!agreement) throw new NotFoundError("Agreement not found.");
  if (agreement.status === "CANCELLED") throw new ConflictError("This agreement is already cancelled.");

  const scoped = getScopedDb(ctx);
  const endDate = dayKeyToDbDate(storedDayKey(sgToday()));
  let services: EndableService[] = [];
  if (agreement.status === "EFFECTIVE") {
    await requirePermission(ctx, "services", "update");
    const rows = await scoped.clientService.findMany({
      where: { agreementId: agreement.id, deletedAt: null, status: { not: "ENDED" } },
      select: { id: true, serviceName: true, status: true, startDate: true, endDate: true },
    });
    const notStarted = rows.find((row) => row.startDate > endDate);
    if (notStarted) {
      throw new ConflictError(notStarted.serviceName + " starts after today, so this agreement cannot be terminated yet.");
    }
    services = rows;
  } else {
    await assertNoLiveEnvelope(ctx, agreement.generatedDocument.id);
  }

  await scoped.$transaction(async (tx) => {
    for (const service of services) await endServiceInTx(tx, ctx, service, endDate, data.reason);
    await tx.serviceAgreement.update({
      where: { id: agreement.id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    await writeAudit(tx, ctx, {
      action: "SERVICE_AGREEMENT_TERMINATED",
      resource: "billing",
      resourceId: agreement.id,
      summary: "Terminated the service agreement: " + data.reason,
      before: { status: agreement.status },
      after: { status: "CANCELLED", endedServices: services.length },
    });
  });
  return { agreementId: agreement.id, endedServiceCount: services.length };
}
