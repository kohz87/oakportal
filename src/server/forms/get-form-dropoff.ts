import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { computeDropoff } from "./compute-dropoff";
import { loadFormOrThrow } from "./load-form-or-throw";
import { SAVED_DRAFTS_ONLY } from "./saved-drafts-only";
import { toAnswerFields } from "./to-answer-fields";

// Where people stop: how many people reached each question (finished responses plus saved drafts), and how many drafts last stopped there.
// It is built from the drafts still kept (they expire), so it shows recent behaviour only. views is how many browser sessions
// opened the public link (the mockup's first row, "Opened the link").
export async function getFormDropoff(ctx: Ctx, formId: string) {
  await requirePermission(ctx, "forms", "read");
  const form = await loadFormOrThrow(ctx, formId);
  const scoped = getScopedDb(ctx);
  const [fields, drafts] = await Promise.all([
    scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } }),
    scoped.formDraft.findMany({ where: { formId: form.id, expiresAt: { gt: new Date() }, ...SAVED_DRAFTS_ONLY }, select: { answers: true } }),
  ]);
  const rows = computeDropoff(toAnswerFields(fields), drafts.map((draft) => asJsonRecord(draft.answers)), form.submissionsCount);
  return { views: form.viewsCount, submitted: form.submissionsCount, drafts: drafts.length, rows };
}
