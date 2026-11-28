import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { PermissionError } from "@/lib/errors";
import { ENDED_PAUSE_SUFFIX } from "./terminal-company-status";

type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

// Ends the audit summary of a service the archive paused; restoring the company finds its services by it.
export const ARCHIVE_PAUSE_SUFFIX = ": the company was archived";

const OPEN_REQUEST_STATUSES = ["REQUEST_PENDING", "REQUEST_IN_PROGRESS", "REQUEST_WAITING_CLIENT"] as const;

// Stops the work that would keep running for an archived company, inside the archive transaction: open document
// requests are cancelled (their links stop and no reminders go out) and active services are paused (not ended, so
// restoring the company and resuming them is possible). Needs vault:update only if a request is open and
// services:update only if a service is active; without it the archive is refused and nothing changes.
export async function archiveCompanyWork(tx: ScopedTx, ctx: Ctx, companyId: string, cause: "archived" | "ended" = "archived") {
  const ended = cause === "ended";
  const verb = ended ? "Changing the status to one that ends the company" : "Archiving";
  const pauseSuffix = ended ? ENDED_PAUSE_SUFFIX : ARCHIVE_PAUSE_SUFFIX;
  const requests = await tx.clientRequest.findMany({
    where: { companyId, status: { in: [...OPEN_REQUEST_STATUSES] } },
    select: { id: true },
  });
  const services = await tx.clientService.findMany({
    where: { companyId, status: "ACTIVE", deletedAt: null },
    select: { id: true, serviceName: true, status: true },
  });
  if (requests.length > 0 && !(await hasPermission(ctx, "vault", "update"))) {
    throw new PermissionError("This company has open document requests. " + verb + " cancels them, which needs the document request update permission.");
  }
  if (services.length > 0 && !(await hasPermission(ctx, "services", "update"))) {
    throw new PermissionError("This company has active services. " + verb + " pauses them, which needs the services update permission.");
  }
  for (const request of requests) {
    await tx.clientRequest.update({
      where: { id: request.id },
      data: { status: "REQUEST_CANCELLED", cancelledAt: new Date(), nextReminderAt: null },
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_REQUEST_CANCELLED",
      resource: "vault",
      resourceId: request.id,
      summary: ended ? "Cancelled a document request because the company status ended it" : "Cancelled a document request because the company was archived",
    });
  }
  for (const service of services) {
    await tx.clientService.update({ where: { id: service.id }, data: { status: "PAUSED" } });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_PAUSED",
      resource: "services",
      resourceId: service.id,
      summary: "Paused " + service.serviceName + pauseSuffix,
      before: { status: service.status },
      after: { status: "PAUSED" },
    });
  }
  return { requestsCancelled: requests.length, servicesPaused: services.length };
}
