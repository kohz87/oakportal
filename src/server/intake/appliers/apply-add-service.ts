import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { describeVariantForAgent } from "@/server/client-services/describe-variant-for-agent";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { assertLiveCompany } from "@/server/mcp/assert-live-company";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { assertApproverMay } from "./assert-approver-may";
import { SERVICE_ADDED_ACTION, SERVICE_ADD_KEY, SERVICE_START_KEY, SERVICE_YEAR_KEY } from "./onboarding-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Adds a service as the approving person, through the same assign a person would call, then generates its cycles. The approver
// needs services:create, deadlines:create and catalog:read, checked first so the item stays pending for someone who has them.
// The done-marker row is written after the assign, so a re-apply (after the cycles failed) only generates the cycles and never
// adds a second service.
export async function applyAddService(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "services", "create", "the services create permission");
  await assertApproverMay(ctx, "deadlines", "create", "the deadlines create permission");
  await assertApproverMay(ctx, "catalog", "read", "the catalogue read permission");
  if (readAcceptedValue(fields, SERVICE_ADD_KEY) === undefined) throw new ValidationError("Accept the service to add it.");
  const startDay = readAcceptedValue(fields, SERVICE_START_KEY);
  if (typeof startDay !== "string") throw new ValidationError("Accept the start date to add the service.");
  const scoped = getScopedDb(ctx);
  const done = await scoped.auditLog.findFirst({ where: { proposalId: proposal.id, action: SERVICE_ADDED_ACTION }, select: { after: true } });
  if (done) {
    const clientServiceId = readChangeValue(done.after, "clientServiceId");
    if (typeof clientServiceId !== "string") throw new AppError("This service proposal has no details to apply.", "CHANGES_INVALID", 422);
    await generateServiceCycles(ctx, { clientServiceId });
    return;
  }
  const companyId = readChangeValue(proposal.changes, "companyId");
  const serviceVariantId = readChangeValue(proposal.changes, "serviceVariantId");
  const variantVersion = readChangeValue(proposal.changes, "variantVersion");
  const feeDigest = readChangeValue(proposal.changes, "feeDigest");
  if (typeof companyId !== "string" || typeof serviceVariantId !== "string" || typeof variantVersion !== "number" || typeof feeDigest !== "string") {
    throw new AppError("This service proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  // Someone with intake:approve can re-link a pending item, so the company named in the approved changes must still be the
  // item's own; otherwise the approver would add the service to a company the inbox no longer shows.
  if (readChangeValue(proposal.changes, "op") !== "addService" || companyId !== proposal.companyId) {
    throw new ConflictError("This item is linked to another company. Propose it again.");
  }
  await assertLiveCompany(ctx, companyId);
  // The variant and its fees must still be what the agent saw. A changed fee would otherwise bill a different amount than approved.
  const now = await describeVariantForAgent(ctx, serviceVariantId);
  if (now.variant.version !== variantVersion || now.feeDigest !== feeDigest) {
    throw new ConflictError("The service or its fees changed since the proposal. Propose it again.");
  }
  const year = readAcceptedValue(fields, SERVICE_YEAR_KEY);
  const result = await assignServiceVariant(ctx, {
    companyId,
    serviceVariantId,
    startDate: startDay,
    engagementStartYearOfAssessment: typeof year === "number" ? year : undefined,
  });
  // A person's assign returns the new service; the proposal branch is only for agent callers, which this is not.
  if (!("service" in result)) throw new AppError("The service could not be added.", "APPLY_FAILED", 422);
  const clientServiceId = result.service.id;
  await scoped.$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: SERVICE_ADDED_ACTION,
      resource: "services",
      resourceId: clientServiceId,
      summary: "Added a service from an approved proposal",
      proposalId: proposal.id,
      after: { clientServiceId },
    }),
  );
  await generateServiceCycles(ctx, { clientServiceId });
}
