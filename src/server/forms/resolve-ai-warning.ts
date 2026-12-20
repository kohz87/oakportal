import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockSubmissionMeta } from "./lock-submission-meta";

import { readAiReview } from "./read-ai-review";
import { resolveAiWarningSchema } from "./schemas";

// The scoped client has the model methods the lock uses; only its generated type differs from the plain client type.
type LockTx = Parameters<typeof lockSubmissionMeta>[0];

// Clears a response's AI warning with a reason. Needs forms update. The stored review keeps the signature it was
// resolved at, and the list column is cleared, so the response no longer shows "Needs a look". Nothing is sent and no AI is called.
export async function resolveAiWarning(ctx: Ctx, input: unknown): Promise<{ resolvedAt: string }> {
  const data = parseOrThrow(resolveAiWarningSchema, input);
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can resolve a warning.");
  await requirePermission(ctx, "forms", "update");
  const resolvedAt = new Date().toISOString();
  await getScopedDb(ctx).$transaction(async (tx) => {
    // The metadata row lock is taken first; the warning column is read after it, so two resolves cannot both win.
    await lockSubmissionMeta(tx as unknown as LockTx, ctx.workspaceId, data.submissionId, (current) => {
      // Only the four resolved keys are written, into the stored review as it is (nothing is normalised); with no readable review only the column changes.
      if (!readAiReview(current)) return {};
      const stored = asJsonRecord(current.aiReview);
      return {
        aiReview: {
          ...stored,
          resolvedWarningSignature: stored.warningSignature ?? null,
          resolvedAt,
          resolvedByUserId: ctx.userId,
          resolvedReason: data.reason,
        },
      };
    });
    const row = await tx.formSubmission.findFirst({
      where: { id: data.submissionId, formId: data.formId, deletedAt: null },
      select: { hasUnresolvedAiWarning: true },
    });
    if (!row) throw new NotFoundError("Response not found");
    if (!row.hasUnresolvedAiWarning) throw new ValidationError("There is no warning to resolve.");
    await tx.formSubmission.updateMany({
      where: { id: data.submissionId, formId: data.formId },
      data: { hasUnresolvedAiWarning: false },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_AI_WARNING_RESOLVED",
      resource: "forms",
      resourceId: data.submissionId,
      summary: "Resolved an AI warning on a response",
      after: { formId: data.formId, reason: data.reason },
    });
  });
  return { resolvedAt };
}
