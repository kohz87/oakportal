import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { NEEDS_ATTENTION_RUN_WHERE } from "./needs-attention-where";

// The number of runs waiting for a person, for the nav badge. Zero without permission to read automations (the badge is then left out).
export async function countRunsNeedingAttention(ctx: Ctx): Promise<number> {
  if (!(await hasPermission(ctx, "automations", "read"))) return 0;
  return getScopedDb(ctx).automationRun.count({ where: NEEDS_ATTENTION_RUN_WHERE });
}
