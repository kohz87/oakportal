import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { asRecord } from "./as-record";
import { hashJson } from "./hash-json";
import { loadRuleCatalog } from "./load-rule-catalog";
import { proposeServiceChange } from "./propose-service-change";
import { triggerDeadlineReconcile } from "./trigger-deadline-reconcile";
import { resolveParameterValues } from "./resolve-parameter-values";
import { updateServiceParametersSchema } from "./schemas";

// Merges entered parameter values into one rule of a service and re-derives its applicability.
export async function updateServiceParameters(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(updateServiceParametersSchema, input);
  await requirePermission(ctx, "services", "update");
  const scoped = getScopedDb(ctx);
  const service = await scoped.clientService.findFirst({ where: { id: data.clientServiceId, deletedAt: null }, select: { id: true } });
  if (!service) throw new NotFoundError("Service not found.");
  const row = await scoped.clientServiceDeadlineRule.findFirst({
    where: { clientServiceId: service.id, ruleId: data.ruleId },
  });
  if (!row) throw new NotFoundError("This rule is not attached to the service.");
  const catalog = await loadRuleCatalog(scoped, [data.ruleId]);
  const version = catalog.get(data.ruleId)?.version ?? null;
  const merged = { ...asRecord(row.parameterValues), ...data.parameterValues };
  const resolved = resolveParameterValues(version?.parameterDefinitions ?? [], {}, merged);
  const state = resolved.missing.length > 0 ? "MISSING_INPUT" : "APPLICABLE";
  const reason = resolved.missing.length > 0 ? "Missing: " + resolved.missing.join(", ") : null;
  const configHash = version ? hashJson({ versionId: version.id, values: resolved.values }) : null;

  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      {
        operation: "UPDATE_PARAMETERS",
        clientServiceId: service.id,
        ruleId: data.ruleId,
        parameterValues: data.parameterValues as Prisma.InputJsonObject,
      },
      "Drafted by " + (ctx.actorName ?? "agent") + ": update parameters of a service rule",
    );
  }

  const updated = await scoped.$transaction(async (tx) => {
    const updated = await tx.clientServiceDeadlineRule.update({
      where: { id: row.id },
      data: {
        parameterValues: resolved.values as Prisma.InputJsonObject,
        parameterProvenance: resolved.provenance as Prisma.InputJsonObject,
        applicabilityState: state,
        applicabilityReason: reason,
        configHash,
        lastEvaluatedVersionId: version?.id ?? null,
        updatedById: ctx.userId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_PARAMETERS_UPDATED",
      resource: "services",
      resourceId: service.id,
      summary: "Updated parameters of a service rule (" + state + ")",
      before: { parameterValues: row.parameterValues, applicabilityState: row.applicabilityState },
      after: { parameterValues: updated.parameterValues, applicabilityState: updated.applicabilityState },
    });
    return updated;
  });
  // A rule that just became applicable adds its deadlines; changed parameters re-date the open ones.
  await triggerDeadlineReconcile(ctx.workspaceId, { clientServiceId: service.id });
  return updated;
}
