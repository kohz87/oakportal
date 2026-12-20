import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockSubmissionMeta } from "../lock-submission-meta";
import { readReviewState } from "./read-review-state";
import { REVIEW_STATUS_LABEL, type ReviewStatus } from "./review-status";
import { setReviewStatusSchema } from "./response-schemas";

type LockTx = Parameters<typeof lockSubmissionMeta>[0];

// Sets a response's review state, or undoes it with New. Forms update. Other metadata keys (AI review, tags) are kept. Setting the
// state it already has changes nothing and writes no audit row.
export async function setResponseReviewStatus(ctx: Ctx, input: unknown): Promise<{ status: ReviewStatus; previous: ReviewStatus }> {
  const data = parseOrThrow(setReviewStatusSchema, input);
  await requirePermission(ctx, "forms", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to change a review state.");
  const userId = ctx.userId;
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
    select: { id: true },
  });
  if (!submission) throw new NotFoundError("Response not found");
  return scoped.$transaction(async (tx) => {
    let previous: ReviewStatus = "new";
    let changed = false;
    // The scoped transaction is an extended client; lockSubmissionMeta's Tx type is the raw one. Same runtime, so the cast is only typing.
    const stored = await lockSubmissionMeta(tx as unknown as LockTx, ctx.workspaceId, submission.id, (current) => {
      previous = readReviewState(current).status;
      if (previous === data.status) return {};
      changed = true;
      if (data.status === "new") return { responseReviewStatus: undefined, reviewedAt: undefined, reviewedById: undefined };
      return { responseReviewStatus: data.status, reviewedAt: new Date().toISOString(), reviewedById: userId };
    });
    if (stored === null) throw new NotFoundError("Response not found");
    if (changed) {
      await writeAudit(tx, ctx, {
        action: "FORM_RESPONSE_REVIEW_SET",
        resource: "forms",
        resourceId: submission.id,
        summary: "Set a form response to " + REVIEW_STATUS_LABEL[data.status],
        before: { status: previous },
        after: { status: data.status },
      });
    }
    return { status: data.status, previous };
  });
}
