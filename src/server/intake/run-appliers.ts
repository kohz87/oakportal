import type { FieldForApply, ProposalForApply } from "./appliers/intake-applier";
import type { Ctx } from "@/lib/ctx/types";
import { groupFieldsByApplier } from "./appliers/group-fields-by-applier";
import { unsupportedResourceMessage } from "./appliers/unsupported-resource-message";
import { applyErrorMessage } from "./apply-error-message";

// Runs the accepted fields through the appliers that claim them, one group at a time. A group that fails adds a message and
// the others still run. Each applier commits on its own, so this is not part of any caller's transaction.
export async function runAppliers(
  ctx: Ctx,
  proposal: ProposalForApply,
  accepted: readonly FieldForApply[],
): Promise<{ appliedKeys: string[]; failures: string[] }> {
  const { groups, unclaimed } = groupFieldsByApplier(accepted);
  const failures: string[] = [];
  const appliedKeys: string[] = [];
  if (unclaimed.length > 0) failures.push(unsupportedResourceMessage(proposal.resource));
  for (const group of groups) {
    try {
      await group.applier.apply(ctx, proposal, group.fields);
      appliedKeys.push(...group.fields.map((field) => field.fieldKey));
    } catch (err) {
      failures.push(applyErrorMessage(err));
    }
  }
  return { appliedKeys, failures };
}
