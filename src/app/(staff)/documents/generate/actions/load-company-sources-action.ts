"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { loadCompanySources } from "@/server/generation/sources/load-company-sources";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The people and fees each chosen company offers for the person and fee questions of the chosen templates.
export async function loadCompanySourcesAction(input: { templateIds: string[]; companyIds: string[]; templateVersions?: Record<string, number> }): Promise<ActionResult<{ sources: CompanySource[] }>> {
  try {
    const ctx = await requireCtx();
    const templateIds = Array.isArray(input.templateIds) ? input.templateIds.map(String) : [];
    const companyIds = Array.isArray(input.companyIds) ? input.companyIds.map(String) : [];
    return { ok: true, sources: await loadCompanySources(ctx, { templateIds, companyIds, templateVersions: input.templateVersions }) };
  } catch (err) {
    return mapActionError(err);
  }
}
