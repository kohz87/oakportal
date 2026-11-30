import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { SETTING_KEYS, SETTING_KEY_PREFIX, type SettingKey } from "./agency-field-keys";
import { assertApproverMay } from "./assert-approver-may";
import { keyWithin } from "./field-keys";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { readChangeValue } from "./read-change-value";
import { settingValueSchema } from "./setting-value-schema";
import { readWorkspaceSettingValue } from "./workspace-setting-value";
import { writeWorkspaceSetting } from "./write-workspace-setting";

// Saves an approved setting as the approving person (needs workspace:update). A key outside the allowlist is refused even when its
// row was forged. A value that has changed since the proposal is refused, so the approver sees the new state before deciding.
export async function applyWorkspaceSetting(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "workspace", "update", "the workspace update permission");
  for (const field of fields) {
    const key = keyWithin(field.fieldKey, SETTING_KEY_PREFIX);
    if (!(SETTING_KEYS as readonly string[]).includes(key)) {
      throw new AppError("An agent cannot change that setting.", "SETTING_NOT_ALLOWED", 422);
    }
    const settingKey = key as SettingKey;
    if (readChangeValue(proposal.changes, "key") !== settingKey) {
      throw new AppError("This proposal does not match the setting it names.", "CHANGES_INVALID", 422);
    }
    if ((await readWorkspaceSettingValue(ctx.workspaceId, settingKey)) !== readChangeValue(proposal.changes, "from")) {
      throw new ConflictError("This setting changed after the proposal. Make a new proposal to change it.");
    }
    if (typeof field.incomingValue !== "string") {
      throw new AppError("This proposal has no value to save.", "CHANGES_INVALID", 422);
    }
    // Validated here for the message; the settings service checks the value again when it saves it.
    parseOrThrow(settingValueSchema(settingKey), field.incomingValue);
    await writeWorkspaceSetting(ctx, settingKey, field.incomingValue);
  }
}
