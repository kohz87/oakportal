import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { deriveResponseStatus, type ResponseStatus } from "./derive-response-status";
import { loadIntakeProposalRefs } from "./load-intake-proposal-refs";
import { readReviewState } from "./responses/read-review-state";

export interface RecentSubmission {
  id: string;
  formId: string;
  formTitle: string;
  respondentName: string | null;
  /** The name, else the email, else "Someone": what the widget shows for who answered. */
  respondentLabel: string;
  submittedAt: Date;
  status: ResponseStatus;
}

// The most recently completed responses across all forms, newest first, each with its status word. A form in the recycle bin is left out.
export async function listRecentSubmissions(ctx: Ctx, take = 8): Promise<RecentSubmission[]> {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formSubmission.findMany({
    where: { deletedAt: null, form: { deletedAt: null } },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    take,
    select: { id: true, formId: true, respondentName: true, respondentEmail: true, submittedAt: true, metadata: true, hasUnresolvedAiWarning: true },
  });
  if (rows.length === 0) return [];
  const [forms, intake] = await Promise.all([
    scoped.form.findMany({ where: { id: { in: rows.map((row) => row.formId) } }, select: { id: true, title: true } }),
    loadIntakeProposalRefs(ctx, rows.map((row) => row.id)),
  ]);
  const titles = new Map(forms.map((form) => [form.id, form.title]));
  return rows.map((row) => ({
    id: row.id,
    formId: row.formId,
    formTitle: titles.get(row.formId) ?? "Form",
    respondentName: row.respondentName,
    respondentLabel: maskIdText((row.respondentName ?? "").trim() || (row.respondentEmail ?? "").trim() || "Someone"),
    submittedAt: row.submittedAt,
    status: deriveResponseStatus({ review: readReviewState(row.metadata).status, flagged: row.hasUnresolvedAiWarning, sentToIntake: intake.has(row.id) }),
  }));
}
