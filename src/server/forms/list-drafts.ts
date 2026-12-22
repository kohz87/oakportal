import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { draftProgress } from "./draft-progress";
import { loadCompanyNames } from "./load-company-names";
import { loadFormOrThrow } from "./load-form-or-throw";
import { SAVED_DRAFTS_ONLY } from "./saved-drafts-only";

export interface DraftRow {
  id: string;
  respondentEmail: string | null;
  respondentName: string | null;
  companyName: string | null;
  progress: number;
  lastSavedAt: Date;
  expiresAt: Date;
}

// Saved drafts that have not expired, most recently saved first, with how far each person has got.
export async function listDrafts(ctx: Ctx, formId: string): Promise<DraftRow[]> {
  await requirePermission(ctx, "forms", "read");
  const form = await loadFormOrThrow(ctx, formId);
  const scoped = getScopedDb(ctx);
  const [drafts, fields] = await Promise.all([
    scoped.formDraft.findMany({
      where: { formId: form.id, expiresAt: { gt: new Date() }, ...SAVED_DRAFTS_ONLY },
      orderBy: [{ lastSavedAt: "desc" }, { id: "asc" }],
      select: { id: true, respondentName: true, respondentEmail: true, companyId: true, answers: true, lastSavedAt: true, expiresAt: true },
    }),
    scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" }, select: { key: true, type: true, inputType: true, condition: true } }),
  ]);
  const companies = await loadCompanyNames(ctx, drafts.flatMap((draft) => (draft.companyId ? [draft.companyId] : [])));
  return drafts.map((draft) => ({
    id: draft.id,
    respondentEmail: draft.respondentEmail,
    respondentName: draft.respondentName,
    companyName: draft.companyId ? (companies.get(draft.companyId) ?? null) : null,
    progress: draftProgress(fields, asJsonRecord(draft.answers)),
    lastSavedAt: draft.lastSavedAt,
    expiresAt: draft.expiresAt,
  }));
}