import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "./propose-service-change";
import { pauseServiceSchema } from "./schemas";

// Pauses an active service. Its deadlines are kept (they show a paused flag); nothing is cancelled.
export async function pauseClientService(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(pauseServiceSchema, input);
  await requirePermission(ctx, "services", "update");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null } });
  if (!service) throw new NotFoundError("Service not found.");
  if (service.status !== "ACTIVE") throw new ConflictError("Only an active service can be paused.");
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      { operation: "PAUSE_SERVICE", clientServiceId: service.id, reason: data.reason ?? null },
      "Drafted by " + (ctx.actorName ?? "agent") + ": pause " + service.serviceName,
    );
  }
  return scoped.$transaction(async (tx) => {
    const row = await tx.clientService.update({ where: { id: service.id }, data: { status: "PAUSED" } });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_PAUSED",
      resource: "services",
      resourceId: service.id,
      summary: "Paused " + service.serviceName + (data.reason ? ": " + data.reason : ""),
      before: { status: service.status },
      after: { status: row.status },
    });
    return row;
  });
}
