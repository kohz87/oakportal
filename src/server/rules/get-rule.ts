import { requirePermission } from "@/lib/permissions/require-permission";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRuleView } from "./build-rule-view";
import { ruleIdSchema } from "./schemas";

// One rule with its current version, its draft (if any), and the version history.
export async function getRule(ctx: Ctx, input: unknown) {
  const { ruleId } = parseOrThrow(ruleIdSchema, input);
  await requirePermission(ctx, "rules", "read");
  return buildRuleView(getScopedDb(ctx), ruleId);
}
