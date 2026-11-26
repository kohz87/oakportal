import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadCompanyNames } from "./load-company-names";
import { readSubmissionMeta } from "./read-submission-meta";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { submissionRefSchema } from "./schemas";
import { listSubmissionUploads } from "./list-submission-uploads";

// One response with the form's questions. ID number answers are returned as their stored mask, never decrypted.
export async function getSubmission(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(submissionRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
  });
  if (!submission) throw new NotFoundError("Response not found");
  const [form, fields, companies, proposal, files] = await Promise.all([
    scoped.form.findFirst({ where: { id: data.formId }, select: { id: true, title: true, submissionsCount: true } }),
    scoped.formField.findMany({ where: { formId: data.formId }, orderBy: { position: "asc" } }),
    loadCompanyNames(ctx, submission.companyId ? [submission.companyId] : []),
    scoped.proposal.findFirst({ where: { sourceKind: "FORM", sourceRef: submission.id }, select: { id: true, status: true, changes: true } }),
    listSubmissionUploads(ctx, submission.id),
  ]);
  return {
    submission,
    form,
    fields,
    companyName: submission.companyId ? (companies.get(submission.companyId) ?? null) : null,
    review: readSubmissionMeta(submission.metadata),
    proposal,
    files,
  };
}
