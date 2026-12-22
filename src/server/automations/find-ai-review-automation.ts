import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findEnabledAiReviewRival } from "./find-enabled-ai-review-rival";

// The enabled automation that runs AI review on a form's responses, if any. The response page shows its Re-run button only when this is set.
export async function findAiReviewAutomation(ctx: Ctx, formId: string): Promise<{ id: string; name: string } | null> {
  await requirePermission(ctx, "automations", "read");
  return findEnabledAiReviewRival(getScopedDb(ctx), formId, "");
}
