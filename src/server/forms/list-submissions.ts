import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ResponseStatus } from "./derive-response-status";
import { givenCompanyName } from "./given-company-name";
import { loadCompanyNames } from "./load-company-names";
import { loadFormOrThrow } from "./load-form-or-throw";
import { loadIntakeProposalRefs } from "./load-intake-proposal-refs";
import { exportFieldTemplates } from "./export/export-field-templates";
import { maskedAnswerRecord } from "./export/masked-answer-record";
import { nameOwnerFiles } from "./export/name-owner-files";
import { loadFormQuestions } from "./asked/load-form-questions";
import { responseQuestions } from "./asked/response-questions";
import { answerColumnsFor, type AnswerColumn } from "./responses/answer-columns";
import { companyAnswerKey } from "./responses/company-answer-key";
import { findMatchingIds } from "./responses/find-matching-ids";
import { loadAttachmentRows } from "./responses/load-attachment-rows";
import { loadResponseLinks } from "./responses/load-response-links";
import { listSubmissionsSchema } from "./responses/response-schemas";
import { responseWhereSql } from "./responses/response-where-sql";
import type { ReviewStatus } from "./responses/review-status";
import type { AiReviewTone } from "./ai-review-status-text";
import { toSubmissionRow } from "./responses/to-submission-row";

export interface SubmissionRow {
  id: string;
  /** The last 8 characters of the id, upper case: what a respondent is shown as their reference. */
  reference: string;
  respondentName: string | null;
  respondentEmail: string | null;
  companyName: string | null;
  /** True when the response has a company this person may not view; companyName is then null. */
  companyHidden?: boolean;
  /** The company name the respondent typed, while the response is not linked to a company yet. */
  givenCompanyName: string | null;
  submittedAt: Date;
  status: ResponseStatus;
  reviewStatus: ReviewStatus;
  flagged: boolean;
  /** The status of this response's own AI review, in the words its page uses. */
  aiReview: { text: string; tone: AiReviewTone };
  tags: string[];
  /** The files of the response, names masked. */
  attachments: { uploadId: string; name: string; sizeBytes: number | null }[];
  /** Short answer texts by question key (ID numbers masked, files by name, a drawn signature as "Signed"). */
  cells: Record<string, string>;
  /** The wording an answer was given under, by question key, where it is not today's (cut like the cells). */
  askedAs: Record<string, string>;
}

export interface SubmissionPage {
  rows: SubmissionRow[];
  total: number;
  page: number;
  pageSize: number;
  /** The answer columns the form's table settings offer, in order, with the ones shown by default marked. */
  answerColumns: AnswerColumn[];
}

const CELL_LENGTH = 200;

// One page of the responses to a form, newest first. Filtering, search and paging happen in the database, so every response can be reached.
// Search reads names, email, company, the linked contact, tags and the reference, never the other answers. Cells hold only short answer texts, never raw answers;
// an answer given under another wording than the column's carries that wording (askedAs).
export async function listSubmissions(ctx: Ctx, input: unknown): Promise<SubmissionPage> {
  const data = parseOrThrow(listSubmissionsSchema, input);
  await requirePermission(ctx, "forms", "read");
  const form = await loadFormOrThrow(ctx, data.formId);
  const db = getScopedDb(ctx);
  const fields = await loadFormQuestions(ctx, form.id);
  const seesCompanies = await hasPermission(ctx, "companies", "read");
  const answerColumns = answerColumnsFor(fields, readFormSettings(form.settings).responseTable);
  const where = responseWhereSql({
    workspaceId: ctx.workspaceId,
    formId: form.id,
    filter: { status: data.status, q: data.q, tags: data.tags, notTags: data.notTags, from: data.from ?? null, to: data.to ?? null },
    companyKey: companyAnswerKey(fields),
    searchCompanyNames: seesCompanies,
    searchContacts: await hasPermission(ctx, "contacts", "read"),
  });
  let pageNumber = data.page;
  let found = await findMatchingIds(ctx, where, { offset: (pageNumber - 1) * data.pageSize, limit: data.pageSize });
  // A page past the end (the last rows were deleted, or the address is old) shows the last real page instead of an empty list.
  if (found.ids.length === 0 && found.total > 0 && pageNumber > 1) {
    pageNumber = Math.ceil(found.total / data.pageSize);
    found = await findMatchingIds(ctx, where, { offset: (pageNumber - 1) * data.pageSize, limit: data.pageSize });
  }
  if (found.ids.length === 0) return { rows: [], total: found.total, page: pageNumber, pageSize: data.pageSize, answerColumns };
  const loaded = await db.formSubmission.findMany({
    where: { id: { in: found.ids }, formId: form.id, deletedAt: null },
    select: { id: true, respondentName: true, respondentEmail: true, companyId: true, contactId: true, answers: true, askedQuestions: true, submittedAt: true, metadata: true, hasUnresolvedAiWarning: true },
  });
  const byId = new Map(loaded.map((row) => [row.id, row]));
  const [intake, links, attachments] = await Promise.all([
    loadIntakeProposalRefs(ctx, found.ids),
    loadResponseLinks(ctx, loaded),
    loadAttachmentRows(ctx, found.ids),
  ]);
  const companies = seesCompanies ? await loadCompanyNames(ctx, [...links.values()].flatMap((link) => (link.companyId ? [link.companyId] : []))) : new Map<string, string>();
  const columns = answerColumns.flatMap((column) => {
    const field = fields.find((candidate) => candidate.key === column.key);
    return field ? [field] : [];
  });
  const fieldTemplates = exportFieldTemplates(fields);
  const cut = (texts: Record<string, string>) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, text.length > CELL_LENGTH ? text.slice(0, CELL_LENGTH) + "…" : text]));
  const rows: SubmissionRow[] = [];
  for (const id of found.ids) {
    const row = byId.get(id);
    if (!row) continue;
    const files = attachments.get(id) ?? [];
    const companyId = links.get(id)?.companyId ?? null;
    const questions = responseQuestions({ today: fields, asked: row.askedQuestions, answers: row.answers, fileKeys: files.map((file) => file.fieldKey) });
    const names = nameOwnerFiles(files, { fieldTemplates, form, submissionId: id, submittedAt: row.submittedAt, answers: maskedAnswerRecord(row.answers, fields) });
    const parts = toSubmissionRow({
      row,
      sentToIntake: intake.has(id),
      columns,
      questions,
      attachments: files.map((file) => ({ uploadId: file.uploadId, fileId: file.fileId, name: names.get(file.uploadId) ?? file.name, sizeBytes: Number(file.sizeBytes) })),
    });
    rows.push({
      id,
      reference: parts.reference,
      respondentName: row.respondentName,
      respondentEmail: row.respondentEmail,
      companyName: companyId ? (companies.get(companyId) ?? null) : null,
      companyHidden: companyId !== null && !seesCompanies,
      givenCompanyName: companyId ? null : givenCompanyName(questions.fields, row.answers),
      submittedAt: row.submittedAt,
      status: parts.status,
      reviewStatus: parts.reviewStatus,
      flagged: parts.flagged,
      aiReview: parts.aiReview,
      tags: parts.tags,
      attachments: parts.attachments,
      cells: cut(parts.cells),
      askedAs: cut(parts.askedAs),
    });
  }
  return { rows, total: found.total, page: pageNumber, pageSize: data.pageSize, answerColumns };
}
