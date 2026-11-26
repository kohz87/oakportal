import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { markReviewedSchema } from "./schemas";
import { toInputJson } from "./to-input-json";
import { readSubmissionMeta } from "./read-submission-meta";

// Stamps a response as reviewed by the signed-in person, or clears the stamp. Kept in FormSubmission.metadata.
export async function markSubmissionReviewed(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(markReviewedSchema, input);
  await requirePermission(ctx, "forms", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to mark a response reviewed.");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({ where: { id: data.submissionId, formId: data.formId, deletedAt: null } });
  if (!submission) throw new NotFoundError("Response not found");
  const stamp = data.reviewed ? { reviewedAt: new Date().toISOString(), reviewedById: ctx.userId } : { reviewedAt: null, reviewedById: null };
  const base = submission.metadata && typeof submission.metadata === "object" && !Array.isArray(submission.metadata) ? submission.metadata : {};
  return scoped.$transaction(async (tx) => {
    await tx.formSubmission.updateMany({ where: { id: submission.id }, data: { metadata: toInputJson({ ...base, ...stamp }) } });
    await writeAudit(tx, ctx, {
      action: data.reviewed ? "FORM_RESPONSE_REVIEWED" : "FORM_RESPONSE_UNREVIEWED",
      resource: "forms",
      resourceId: submission.id,
      summary: (data.reviewed ? "Marked reviewed" : "Cleared review on") + " a form response",
    });
    return { reviewed: data.reviewed, review: readSubmissionMeta(stamp) };
  });
}
