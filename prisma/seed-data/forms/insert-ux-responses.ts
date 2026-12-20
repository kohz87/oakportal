// Writes one made-up response per row as a FormSubmission (raw seed write), then sets the form's submissionsCount. A row
// with an upload is stored first, so its FormUpload row has a submission to point at; the answer is then set to [fileId].
import type { Prisma, PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { newId } from "../../../src/lib/ids/new-id";
import { storeUxUpload } from "./store-ux-upload";
import { buildAiReview } from "./ux/build-ai-review";
import { buildResponseMetadata } from "./ux/build-response-metadata";
import { fillAnswerMarks } from "./ux/fill-answer-marks";
import { makeSignaturePng } from "./ux/make-signature-png";
import type { UxResponse } from "./ux/ux-form-types";

const DAY_MS = 86_400_000;

export async function insertUxResponses(db: PrismaClient, ctx: Ctx, formId: string, rows: UxResponse[]): Promise<void> {
  const signaturePng = makeSignaturePng();
  const now = Date.now();
  for (const row of rows) {
    const submissionId = newId();
    const metadata = buildResponseMetadata(row);
    let aiReviewStatus: string | null = null;
    let hasUnresolvedAiWarning = false;
    if (row.aiReview) {
      const review = buildAiReview(row.aiReview);
      Object.assign(metadata, review.metadata);
      aiReviewStatus = review.aiReviewStatus;
      hasUnresolvedAiWarning = review.hasUnresolvedAiWarning;
    }
    const answers = fillAnswerMarks(row.answers, signaturePng);
    await db.formSubmission.create({
      data: {
        id: submissionId,
        workspaceId: ctx.workspaceId,
        formId,
        status: "COMPLETED",
        respondentName: row.name,
        respondentEmail: row.email,
        answers: answers as Prisma.InputJsonValue,
        metadata: metadata as Prisma.InputJsonValue,
        aiReviewStatus,
        hasUnresolvedAiWarning,
        submittedAt: new Date(now - row.daysAgo * DAY_MS),
      },
    });
    if (row.upload) {
      const fileId = await storeUxUpload(db, ctx, { formId, submissionId, fieldKey: row.upload.fieldKey, name: row.upload.name });
      await db.formSubmission.update({
        where: { id: submissionId },
        data: { answers: { ...answers, [row.upload.fieldKey]: [fileId] } as Prisma.InputJsonValue },
      });
    }
  }
  await db.form.update({ where: { id: formId }, data: { submissionsCount: rows.length } });
}
