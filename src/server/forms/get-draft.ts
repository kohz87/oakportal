import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { resolvePresetOptions } from "./resolve-preset-options";
import { draftProgress } from "./draft-progress";
import { loadCompanyNames } from "./load-company-names";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";

// One saved draft with the form's questions and how far it got. ID number answers stay masked, and NRIC/FIN-shaped text kept as imported is masked for display.
export async function getDraft(ctx: Ctx, formId: string, draftId: string) {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId, formId } });
  if (!draft) throw new NotFoundError("Draft not found");
  const fields = await resolvePresetOptions(ctx, await scoped.formField.findMany({ where: { formId }, orderBy: { position: "asc" } }));
  const answers = draft.answers && typeof draft.answers === "object" && !Array.isArray(draft.answers) ? (draft.answers as Record<string, unknown>) : {};
  const companies = await loadCompanyNames(ctx, draft.companyId ? [draft.companyId] : []);
  return {
    draft: { ...draft, answers: maskIdJson(draft.answers) },
    fields,
    progress: draftProgress(fields, answers),
    companyName: draft.companyId ? (companies.get(draft.companyId) ?? null) : null,
  };
}
