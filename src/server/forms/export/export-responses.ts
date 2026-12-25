import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadFormOrThrow } from "@/server/forms/load-form-or-throw";
import { exportResponsesSchema } from "@/server/forms/responses/response-schemas";
import { loadFormQuestions } from "@/server/forms/asked/load-form-questions";
import { buildXlsx } from "./build-xlsx";
import { draftExportRow } from "./draft-export-row";
import { exportColumns } from "./export-columns";
import { exportDetailsRows } from "./export-details-rows";
import { EXPORT_ROW_LIMIT } from "./export-row-limit";
import { exportFileName } from "./export-file-name";
import { loadExportRows } from "./load-export-rows";
import { responseExportRow } from "./response-export-row";
import type { XlsxSheet } from "./xlsx-types";

// Builds the staff export: a Responses sheet, a Drafts sheet when asked, and an Export details sheet. Forms read, person only. Audited with
// counts and the filter words (no ids, no names).
export async function exportResponses(
  ctx: Ctx,
  input: unknown,
  options: { rowLimit?: number } = {},
): Promise<{ fileName: string; bytes: Uint8Array; responses: number; drafts: number }> {
  await requirePermission(ctx, "forms", "read");
  if (ctx.actor !== "person" || ctx.userId === null) throw new PermissionError("Only a signed-in person can export responses.");
  const data = parseOrThrow(exportResponsesSchema, input);
  if (data.scope === "selected" && data.ids.length === 0) throw new ValidationError("Choose at least one response to export.");
  const form = await loadFormOrThrow(ctx, data.formId);
  const fields = await loadFormQuestions(ctx, form.id);
  const filter = { status: data.status, q: data.q, tags: data.tags, notTags: data.notTags, from: data.from ?? null, to: data.to ?? null };
  const exported = await loadExportRows(ctx, { scope: data.scope, filter, ids: data.ids, includeDrafts: data.includeDrafts, ...(options.rowLimit !== undefined ? { rowLimit: options.rowLimit } : {}) }, form, fields);
  const columns = exportColumns(fields, exported.submissions);
  // A saved draft is not sent yet: it answers the form as it is now.
  const draftColumns = exportColumns(fields);
  const lastEdit = Math.max(0, ...fields.map((field) => field.updatedAt.getTime()));
  const sheets: XlsxSheet[] = [
    {
      name: "Responses",
      header: ["Reference", "Status", "Submitted", "Respondent", "Email", "Tags", "Attachments", "Attachment names", ...columns.map((column) => column.label)],
      rows: exported.submissions.map((submission) =>
        responseExportRow({
          row: submission,
          answers: submission.answers,
          columns,
          questions: submission.questions,
          uploadNames: submission.uploadNames,
        }),
      ),
      filter: true,
    },
  ];
  if (data.includeDrafts) {
    sheets.push({
      name: "Drafts",
      header: ["Draft saved", "Respondent", "Email", "Attachments", "Attachment names", ...draftColumns.map((column) => column.label), "Locale"],
      rows: exported.drafts.map((draft) => draftExportRow({ draft, answers: draft.answers, columns: draftColumns, fields, uploadNames: draft.uploadNames })),
      filter: true,
    });
  }
  const exportedAt = new Date();
  sheets.push({
    name: "Export details",
    header: ["Property", "Value"],
    rows: exportDetailsRows({
      formTitle: form.title,
      exportedAt,
      exportedBy: ctx.actorName ?? "A staff member",
      scope: data.scope,
      filter,
      selectedCount: data.ids.length,
      responses: exported.submissions.length,
      matched: exported.matched,
      limit: options.rowLimit ?? EXPORT_ROW_LIMIT,
      drafts: exported.drafts.length,
      includeDrafts: data.includeDrafts,
      wordingUnknown: exported.submissions.filter((submission) => submission.questions.maybeReworded || (!submission.questions.wordingKept && submission.submittedAt.getTime() < lastEdit)).length,
    }),
    filter: false,
    widths: [24, 60],
  });
  const bytes = await buildXlsx(sheets);
  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "FORM_RESPONSES_EXPORTED",
      resource: "forms",
      resourceId: form.id,
      summary: "Exported form responses to a spreadsheet",
      after: {
        scope: data.scope,
        responses: exported.submissions.length,
        matched: exported.matched,
        drafts: exported.drafts.length,
        status: data.status,
        tags: data.tags,
        notTags: data.notTags,
        from: data.from ?? null,
        to: data.to ?? null,
      },
    }),
  );
  return { fileName: exportFileName(form.slug, exportedAt), bytes, responses: exported.submissions.length, drafts: exported.drafts.length };
}
