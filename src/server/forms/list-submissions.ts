import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { deriveResponseStatus, type ResponseStatus } from "./derive-response-status";
import { loadCompanyNames } from "./load-company-names";
import { loadFormOrThrow } from "./load-form-or-throw";
import { loadIntakeProposalRefs } from "./load-intake-proposal-refs";
import { matchesSubmissionFilter } from "./matches-submission-filter";
import { readSubmissionMeta } from "./read-submission-meta";
import { givenCompanyName } from "./given-company-name";
import { listSubmissionsSchema } from "./schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

export interface SubmissionRow {
  id: string;
  respondentName: string | null;
  respondentEmail: string | null;
  companyName: string | null;
  /** The company name the respondent typed, while the response is not linked to a company yet. */
  givenCompanyName: string | null;
  submittedAt: Date;
  status: ResponseStatus;
  flagged: boolean;
}

export type SubmissionFilter = "all" | "new" | "flagged" | "reviewed" | "intake";

// Responses to one form, newest first, with the status word derived for each. Shows at most 200 rows.
export async function listSubmissions(ctx: Ctx, input: unknown): Promise<SubmissionRow[]> {
  const data = parseOrThrow(listSubmissionsSchema, input);
  await requirePermission(ctx, "forms", "read");
  const form = await loadFormOrThrow(ctx, data.formId);
  const rows = await getScopedDb(ctx).formSubmission.findMany({
    where: { formId: form.id, deletedAt: null },
    orderBy: { submittedAt: "desc" },
    take: 200,
    select: { id: true, respondentName: true, respondentEmail: true, companyId: true, answers: true, submittedAt: true, metadata: true, hasUnresolvedAiWarning: true },
  });
  const unlinked = rows.some((row) => row.companyId === null);
  const fields = unlinked ? await getScopedDb(ctx).formField.findMany({ where: { formId: form.id }, select: { key: true, options: true } }) : [];
  const intake = await loadIntakeProposalRefs(ctx, rows.map((row) => row.id));
  const companies = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  const query = data.q?.toLowerCase() ?? "";
  return rows
    .map((row) => {
      const flagged = row.hasUnresolvedAiWarning;
      const reviewed = readSubmissionMeta(row.metadata).reviewedAt !== null;
      const sentToIntake = intake.has(row.id);
      return {
        id: row.id,
        respondentName: row.respondentName,
        respondentEmail: row.respondentEmail,
        companyName: row.companyId ? (companies.get(row.companyId) ?? null) : null,
        givenCompanyName: row.companyId ? null : givenCompanyName(fields, row.answers),
        submittedAt: row.submittedAt,
        flagged,
        status: deriveResponseStatus({ reviewed, flagged, sentToIntake }),
      };
    })
    .filter((row) => matchesSubmissionFilter(row.status, row.flagged, data.filter))
    .filter((row) => query === "" || [row.respondentName, row.respondentEmail, row.companyName, row.givenCompanyName].some((text) => (text ?? "").toLowerCase().includes(query)));
}