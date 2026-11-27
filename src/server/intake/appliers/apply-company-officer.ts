import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "@/server/companies/assert-company-live";
import { auditJson } from "@/server/companies/audit-json";
import { endOfficerSchema, updateOfficerSchema } from "@/server/companies/schemas";
import { withoutIdSecrets } from "@/server/companies/without-id-secrets";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { OFFICER_CESSATION_KEY, OFFICER_ROLE_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

interface OfficerFrom {
  role: string;
  cessationDay: string | null;
}

const STALE = "This officer changed after the proposal was made. Propose the change again.";

// Applies the accepted officer changes as the approving person: a new role and/or an ended appointment. Everything is
// checked first (cessation not before the appointment, role and cessation still what the agent saw) and written as one
// guarded update in one transaction, so a refusal never leaves half of the change behind. ID numbers are never touched.
export async function applyCompanyOfficer(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const companyId = readChangeValue(proposal.changes, "companyId");
  const officerId = readChangeValue(proposal.changes, "officerId");
  const from = readChangeValue(proposal.changes, "from") as OfficerFrom | undefined;
  const role = readAcceptedValue(fields, OFFICER_ROLE_KEY);
  const cessation = readAcceptedValue(fields, OFFICER_CESSATION_KEY);
  if (typeof companyId !== "string" || typeof officerId !== "string" || !from) {
    throw new AppError("This officer proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  const newRole = typeof role === "string" ? parseOrThrow(updateOfficerSchema, { companyId, officerId, role }).role : undefined;
  const endDate = typeof cessation === "string" ? parseOrThrow(endOfficerSchema, { companyId, officerId, cessationDate: cessation }).cessationDate : undefined;
  if (newRole === undefined && endDate === undefined) throw new ValidationError("Accept a role or an end date to apply.");
  await requirePermission(ctx, "companies", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    const before = await tx.companyOfficer.findFirst({ where: { id: officerId, companyId } });
    if (!before) throw new NotFoundError("Officer not found.");
    const currentDay = before.cessationDate ? before.cessationDate.toISOString().slice(0, 10) : null;
    if (newRole !== undefined && before.role !== from.role) throw new ConflictError(STALE);
    if (endDate !== undefined && currentDay !== from.cessationDay) throw new ConflictError(STALE);
    if (endDate !== undefined && before.appointmentDate && endDate.getTime() < before.appointmentDate.getTime()) {
      throw new ValidationError("Cessation date cannot be before the appointment date.", {
        cessationDate: ["Must be on or after the appointment date."],
      });
    }
    const done = await tx.companyOfficer.updateMany({
      where: { id: officerId, companyId, role: before.role, cessationDate: before.cessationDate },
      data: { ...(newRole === undefined ? {} : { role: newRole }), ...(endDate === undefined ? {} : { cessationDate: endDate, isCurrent: false }) },
    });
    if (done.count !== 1) throw new ConflictError(STALE);
    const after = await tx.companyOfficer.findFirstOrThrow({ where: { id: officerId, companyId } });
    if (newRole !== undefined) {
      await writeAudit(tx, ctx, {
        action: "COMPANY_OFFICER_UPDATED",
        resource: "companies",
        resourceId: companyId,
        summary: "Updated officer " + after.name,
        before: auditJson(withoutIdSecrets(before)),
        after: auditJson(withoutIdSecrets(after)),
      });
    }
    if (endDate !== undefined) {
      const currentOfficerCount = await tx.companyOfficer.count({ where: { companyId, isCurrent: true } });
      await tx.company.update({ where: { id: companyId }, data: { currentOfficerCount } });
      await writeAudit(tx, ctx, {
        action: "COMPANY_OFFICER_ENDED",
        resource: "companies",
        resourceId: companyId,
        summary: "Ended appointment of " + after.name,
        before: auditJson(withoutIdSecrets(before)),
        after: auditJson(withoutIdSecrets(after)),
      });
    }
  });
}
