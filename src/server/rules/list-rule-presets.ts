import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { DEADLINE_RULE_PRESETS } from "@/lib/deadlines/presets/deadline-rule-presets";

// The reviewed statutory presets. Applying one stages a draft; it never publishes.
export async function listRulePresets(ctx: Ctx) {
  await requirePermission(ctx, "rules", "read");
  return Object.values(DEADLINE_RULE_PRESETS);
}
