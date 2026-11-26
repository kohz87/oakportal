import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "./propose-service-change";
import { resumeServiceSchema } from "./schemas";
import { triggerDeadlineReconcile } from "./trigger-deadline-reconcile";

// Resumes a paused service.
export async function resumeClientService(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(resumeServiceSchema, input);
  await requirePermission(ctx, "services", "update");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  if (service.status !== "PAUSED") throw new ConflictError("Only a paused service can be resumed.");
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      { operation: "RESUME_SERVICE", clientServiceId: service.id },
      "Drafted by " + (ctx.actorName ?? "agent") + ": resume " + service.serviceName,
    );
  }
  const resumed = await scoped.$transaction(async (tx) => {
    const row = await tx.clientService.update({ where: { id: service.id }, data: { status: "ACTIVE" } });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_RESUMED",
      resource: "services",
      resourceId: service.id,
      summary: "Resumed " + service.serviceName,
      before: { status: service.status },
      after: { status: row.status },
    });
    return row;
  });
  // Deadlines may have gone stale while the service was paused.
  await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId: service.id });
  return resumed;
}
