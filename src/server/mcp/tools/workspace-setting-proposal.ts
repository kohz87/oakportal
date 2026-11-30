import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { SETTING_KEYS, SETTING_KEY_PREFIX, SETTING_LABELS } from "@/server/intake/appliers/agency-field-keys";
import { settingValueSchema } from "@/server/intake/appliers/setting-value-schema";
import { readWorkspaceSettingValue } from "@/server/intake/appliers/workspace-setting-value";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes a change to one of the three settings an agent may touch. The key is a closed list, so SMTP, MCP switches, tokens, the
// backup password and the rest have no way in. The current value is stored with the proposal, so an approval made after it changed is refused.
export const workspaceSettingProposalTool = defineMcpTool({
  name: "workspace_setting_proposal",
  inputShape: {
    key: z.enum(SETTING_KEYS),
    value: z.string().max(300),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "workspace", "update");
    parseOrThrow(settingValueSchema(args.key), args.value);
    const current = await readWorkspaceSettingValue(ctx.workspaceId, args.key);
    const label = SETTING_LABELS[args.key];
    const value = args.value.trim();
    return createAgentProposal(ctx, {
      resource: "workspace",
      title: "Change " + label.toLowerCase(),
      summary: "Proposed changing the " + label.toLowerCase() + ".",
      changes: { op: "updateWorkspaceSetting", key: args.key, from: current },
      fields: [{ fieldKey: SETTING_KEY_PREFIX + args.key, label, incomingValue: value, currentValue: current }],
    });
  },
});
