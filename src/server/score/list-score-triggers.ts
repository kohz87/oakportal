import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { SCORE_TRIGGER_KINDS, SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import { toTriggerView } from "./to-trigger-view";
import type { ScoreTriggerView } from "./score-trigger-view";

// One row per trigger kind, redacted: the secret is never selected. Needs mcp:read.
export async function listScoreTriggers(ctx: Ctx): Promise<ScoreTriggerView[]> {
  await requirePermission(ctx, "mcp", "read");
  const rows = await getScopedDb(ctx).scoreTrigger.findMany({
    select: { kind: true, triggerUrl: true, enabled: true, lastCalledAt: true, lastStatus: true },
  });
  return SCORE_TRIGGER_KINDS.map((kind) => {
    const row = rows.find((candidate) => candidate.kind === kind);
    if (row) return toTriggerView(row);
    return {
      kind,
      label: SCORE_TRIGGER_LABELS[kind],
      configured: false,
      triggerUrl: "",
      enabled: false,
      lastCalledAt: null,
      lastStatus: null,
    };
  });
}
