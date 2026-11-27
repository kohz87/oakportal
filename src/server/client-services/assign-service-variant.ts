import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyDefaultFeeLinesInTx } from "@/server/billing/apply-default-fee-lines-in-tx";
import { buildClientRuleRow } from "./build-client-rule-row";
import { loadRuleCatalog } from "./load-rule-catalog";
import { proposeServiceChange } from "./propose-service-change";
import { assignServiceSchema } from "./schemas";

// Starts a client service from a service variant: creates the service, one rule row per variant link and the
// variant's default fee lines.
export async function assignServiceVariant(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(assignServiceSchema, input);
  await requirePermission(ctx, "services", "create");
  const scoped = getScopedDb(ctx);
  const [company, variant] = await Promise.all([
    scoped.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true, name: true } }),
    scoped.serviceVariant.findFirst({ where: { id: data.serviceVariantId, deletedAt: null, isActive: true } }),
  ]);
  if (!company) throw new NotFoundError("Company not found.");
  if (!variant) throw new NotFoundError("Service variant not found or not active.");
  const family = await scoped.serviceFamily.findFirst({ where: { id: variant.familyId }, select: { name: true } });
  const activeServiceWhere = { companyId: company.id, serviceVariantId: variant.id, deletedAt: null, status: { not: "ENDED" as const } };
  // A quick refusal before the work; the same check runs again under the lock below, which is the one that counts.
  if (await scoped.clientService.findFirst({ where: activeServiceWhere, select: { id: true } })) {
    throw new ConflictError("This company already has an active service of this variant.");
  }
  const links = await scoped.serviceVariantDeadlineRule.findMany({
    where: { serviceVariantId: variant.id, archivedAt: null },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
  });
  const catalog = await loadRuleCatalog(scoped, links.map((l) => l.ruleId));
  const serviceId = newId();
  const ruleRows = links.map((link) => buildClientRuleRow(link, catalog.get(link.ruleId), data.parameterValues));
  const summary = "Assigned " + variant.name + " to " + company.name;

  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "services",
      {
        operation: "ASSIGN_SERVICE",
        companyId: company.id,
        serviceVariantId: variant.id,
        startDate: data.startDate.toISOString(),
        parameterValues: data.parameterValues as Prisma.InputJsonObject,
      },
      "Drafted by " + (ctx.actorName ?? "agent") + ": " + summary,
    );
  }

  return scoped.$transaction(async (tx) => {
    // One lock per company and variant: two requests assigning the same service at the same moment line up here, and the
    // second sees the first one's service and is refused (there is no unique index to stop a duplicate).
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"assign-service:" + ctx.workspaceId + ":" + company.id + ":" + variant.id}))`;
    if (await tx.clientService.findFirst({ where: activeServiceWhere, select: { id: true } })) {
      throw new ConflictError("This company already has an active service of this variant.");
    }
    const service = await tx.clientService.create({
      data: {
        id: serviceId,
        workspaceId: ctx.workspaceId,
        companyId: company.id,
        source: "MANUAL",
        serviceVariantId: variant.id,
        familyName: family?.name ?? "",
        serviceName: variant.name,
        status: "ACTIVE",
        serviceCadence: variant.serviceCadence,
        customCadenceLabel: variant.customCadenceLabel,
        startDate: data.startDate,
        fieldValues: {},
        engagementStartYearOfAssessment: data.engagementStartYearOfAssessment ?? null,
      },
    });
    if (ruleRows.length > 0) {
      await tx.clientServiceDeadlineRule.createMany({
        data: ruleRows.map((row) => ({
          ...row,
          workspaceId: ctx.workspaceId,
          clientServiceId: serviceId,
          updatedById: ctx.userId,
        })),
      });
    }
    await writeAudit(tx, ctx, {
      action: "CLIENT_SERVICE_ASSIGNED",
      resource: "services",
      resourceId: service.id,
      summary,
      after: { serviceVariantId: variant.id, ruleCount: ruleRows.length },
    });
    // The variant's default fees are part of assigning the service (no separate billing permission check).
    await applyDefaultFeeLinesInTx(tx, ctx, { clientServiceId: service.id });
    return { service, rules: ruleRows };
  });
}
