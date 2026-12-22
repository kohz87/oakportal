import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findEnabledAiReviewRival } from "./find-enabled-ai-review-rival";

// Whether an automation reviews each new response to this form: the form page's "AI check of answers" line. It is about the form, so it needs
// forms:read and not automations:read.
export async function isAiReviewOn(ctx: Ctx, formId: string): Promise<boolean> {
  await requirePermission(ctx, "forms", "read");
  return (await findEnabledAiReviewRival(getScopedDb(ctx), formId, "")) !== null;
}
