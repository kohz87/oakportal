import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { companyAnswerKey } from "@/server/forms/responses/company-answer-key";
import { findMatchingIds } from "@/server/forms/responses/find-matching-ids";
import { loadAttachmentRows } from "@/server/forms/responses/load-attachment-rows";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { responseWhereSql } from "@/server/forms/responses/response-where-sql";
import { toSubmissionRow } from "@/server/forms/responses/to-submission-row";
import { loadIntakeProposalRefs } from "@/server/forms/load-intake-proposal-refs";
import { responseQuestions } from "@/server/forms/asked/response-questions";
import { exportFieldTemplates } from "./export-field-templates";
import { loadExportDrafts } from "./load-export-drafts";
import { maskedAnswerRecord } from "./masked-answer-record";
import { nameOwnerFiles } from "./name-owner-files";
import type { ExportDraft, ExportRequest, ExportSubmission } from "./export-types";
import { uploadNameMap } from "./upload-name-map";

// The responses (and, when asked, the saved drafts) an export covers, answers masked and file names worked out. "All" keeps the date range
// and tags but drops the status and search words; "selected" takes exactly the ids. Drafts are not exported for a selection of responses.
export async function loadExportRows(
  ctx: Ctx,
  request: ExportRequest,
  form: { id: string; title: string; slug: string },
  fields: readonly FormField[],
): Promise<{ submissions: ExportSubmission[]; drafts: ExportDraft[]; matched: number }> {
  const filter: ResponseFilter =
    request.scope === "all"
      ? { ...request.filter, status: "all", q: "" }
      : request.scope === "selected"
        ? { status: "all", q: "", tags: [], notTags: [], from: null, to: null }
        : request.filter;
  const where = responseWhereSql({
    workspaceId: ctx.workspaceId,
    formId: form.id,
    filter,
    companyKey: companyAnswerKey(fields),
    searchCompanyNames: await hasPermission(ctx, "companies", "read"),
    searchContacts: await hasPermission(ctx, "contacts", "read"),
    ids: request.scope === "selected" ? [...request.ids] : undefined,
  });
  const { ids, total: matched } = await findMatchingIds(ctx, where, null, request.rowLimit);
  const db = getScopedDb(ctx);
  const rows =
    ids.length === 0
      ? []
      : await db.formSubmission.findMany({
          where: { id: { in: ids } },
          select: { id: true, respondentName: true, respondentEmail: true, answers: true, askedQuestions: true, submittedAt: true, metadata: true, hasUnresolvedAiWarning: true },
        });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const intake = await loadIntakeProposalRefs(ctx, ids);
  const attachments = await loadAttachmentRows(ctx, ids);
  const fieldTemplates = exportFieldTemplates(fields);

  const submissions: ExportSubmission[] = [];
  for (const id of ids) {
    const row = byId.get(id);
    if (!row) continue;
    const files = attachments.get(id) ?? [];
    const questions = responseQuestions({ today: fields, asked: row.askedQuestions, answers: row.answers, fileKeys: files.map((file) => file.fieldKey) });
    const answers = maskedAnswerRecord(row.answers, [...questions.fields, ...questions.removed]);
    const names = nameOwnerFiles(files, { fieldTemplates, form, submissionId: id, submittedAt: row.submittedAt, answers });
    const shaped = toSubmissionRow({
      row: { id, answers: row.answers, metadata: row.metadata, hasUnresolvedAiWarning: row.hasUnresolvedAiWarning },
      sentToIntake: intake.has(id),
      columns: [],
      questions,
      attachments: files.map((file) => ({ uploadId: file.uploadId, fileId: file.fileId, name: names.get(file.uploadId) ?? file.name })),
    });
    submissions.push({
      reference: shaped.reference,
      status: shaped.status,
      submittedAt: row.submittedAt,
      respondentName: row.respondentName,
      respondentEmail: row.respondentEmail,
      tags: shaped.tags,
      attachmentNames: shaped.attachments.map((file) => file.name),
      answers,
      questions,
      uploadNames: uploadNameMap(files, names),
    });
  }

  const drafts =
    request.includeDrafts && request.scope !== "selected" ? await loadExportDrafts(ctx, form, filter, fieldTemplates, fields) : [];
  return { submissions, drafts, matched };
}
