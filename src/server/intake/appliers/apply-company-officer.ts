import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { endOfficer } from "@/server/companies/end-officer";
import { updateOfficer } from "@/server/companies/update-officer";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { OFFICER_CESSATION_KEY, OFFICER_ROLE_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

interface OfficerFrom {
  role: string;
  cessationDay: string | null;
}

// Applies the accepted officer changes as the approving person: a new role and/or an ended appointment. Refuses when the
// officer's role or cessation date is no longer what the agent saw. ID numbers are never part of these changes.
export async function applyCompanyOfficer(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const companyId = readChangeValue(proposal.changes, "companyId");
  const officerId = readChangeValue(proposal.changes, "officerId");
  const from = readChangeValue(proposal.changes, "from") as OfficerFrom | undefined;
  const role = readAcceptedValue(fields, OFFICER_ROLE_KEY);
  const cessationDate = readAcceptedValue(fields, OFFICER_CESSATION_KEY);
  if (typeof companyId !== "string" || typeof officerId !== "string" || !from) {
    throw new AppError("This officer proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  const officer = await getScopedDb(ctx).companyOfficer.findFirst({ where: { id: officerId, companyId } });
  if (!officer) throw new NotFoundError("Officer not found.");
  if (typeof role === "string" && officer.role !== from.role) {
    throw new ConflictError("This officer's role changed after the proposal was made. Propose the change again.");
  }
  const currentCessation = officer.cessationDate ? officer.cessationDate.toISOString().slice(0, 10) : null;
  if (typeof cessationDate === "string" && currentCessation !== from.cessationDay) {
    throw new ConflictError("This officer's appointment changed after the proposal was made. Propose the change again.");
  }
  if (typeof role === "string") await updateOfficer(ctx, { companyId, officerId, role });
  if (typeof cessationDate === "string") await endOfficer(ctx, { companyId, officerId, cessationDate });
}
