import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { isWorkspaceMember } from "@/lib/workspace/is-workspace-member";
import { isWorkspaceRole } from "@/lib/workspace/is-workspace-role";
import { findMissingStageSettings } from "./find-missing-stage-settings";
import { readStageSetting } from "./read-stage-setting";
import type { ScopedTx } from "./scoped-tx";

type StageToCheck = { name: string; actionType: string; actionConfig: unknown };

// Publishing checks what the new stage types need. A chip adds a bare stage, so settings are optional while drafting, but a
// published stage must have them, and the form, service, member and role it names must exist in this workspace.
export async function assertStageSettingsReady(ctx: Ctx, tx: ScopedTx, stages: readonly StageToCheck[]): Promise<void> {
  const errors = stages.flatMap((stage) => findMissingStageSettings(stage.actionType, stage.actionConfig).map((message) => stage.name + ": " + message));
  for (const stage of stages) {
    const formId = readStageSetting(stage.actionConfig, "formId");
    const variantId = readStageSetting(stage.actionConfig, "serviceVariantId");
    const userId = readStageSetting(stage.actionConfig, "approverUserId");
    const roleId = readStageSetting(stage.actionConfig, "approverRoleId");
    if (formId && !(await tx.form.findFirst({ where: { id: formId, deletedAt: null }, select: { id: true } }))) errors.push(stage.name + ": the chosen form was not found.");
    if (variantId && !(await tx.serviceVariant.findFirst({ where: { id: variantId, deletedAt: null }, select: { id: true } }))) errors.push(stage.name + ": the chosen service was not found.");
    if (userId && !(await isWorkspaceMember(ctx, userId))) errors.push(stage.name + ": the approver is not a member of this workspace.");
    if (roleId && !(await isWorkspaceRole(ctx, roleId))) errors.push(stage.name + ": the approver role was not found.");
  }
  if (errors.length > 0) throw new ValidationError("Some stages are not set up yet.", { stages: errors });
}
