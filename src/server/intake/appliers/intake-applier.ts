import type { Ctx } from "@/lib/ctx/types";
import type { Proposal, ProposalField } from "@/generated/prisma/client";

export type ProposalForApply = Pick<Proposal, "id" | "title" | "resource" | "companyId" | "contactId" | "changes"> & { sourceKind?: Proposal["sourceKind"]; source?: Proposal["source"] };
export type FieldForApply = Pick<ProposalField, "id" | "fieldKey" | "incomingValue"> & Partial<Pick<ProposalField, "label" | "currentValue">>;

// Writes accepted changes of one kind. It calls the owning service, which checks permissions and writes the audit entry.
export interface IntakeApplier {
  readonly id: string;
  // Set when the applier writes a whole agent proposal that has no field rows (the proposal's resource).
  readonly wholeResource?: string;
  claimsField(fieldKey: string): boolean;
  apply(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void>;
}
