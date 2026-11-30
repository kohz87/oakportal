import type { IntakeApplier } from "./intake-applier";
import { applyWorkspaceSetting } from "./apply-workspace-setting";
import { SETTING_KEY_PREFIX } from "./agency-field-keys";

// An agent's workspace setting proposal. It claims every setting.* key, so a forged key for an unlisted setting gets the applier's
// refusal message rather than "no applier".
export const workspaceSettingApplier: IntakeApplier = {
  id: "workspace-setting",
  claimsField: (fieldKey) => fieldKey.startsWith(SETTING_KEY_PREFIX),
  async apply(ctx, proposal, fields) {
    await applyWorkspaceSetting(ctx, proposal, fields);
  },
};
