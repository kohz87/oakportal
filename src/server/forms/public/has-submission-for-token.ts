import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { submissionIdForToken } from "@/server/forms/submission-id-for-token";

// Whether the response this page's one-time token stands for is already stored (a double tap on Submit).
export async function hasSubmissionForToken(ctx: Ctx, formId: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  const found = await getScopedDb(ctx).formSubmission.findFirst({ where: { id: submissionIdForToken(ctx.workspaceId, formId, token) }, select: { id: true } });
  return found !== null;
}
