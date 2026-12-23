"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { loadConfigureDetails, type ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface ConfigureDetailsInput {
  templateIds: string[];
  companyIds: string[];
  templateVersions: Record<string, number>;
  /** Only the people picked from a list whose other details are asked for. */
  companyAnswers: CompanyAnswers;
  documents: { companyId: string; templateId: string; yearEnd: string | null | undefined; keys: string[] }[];
}

// What each company's record holds and lacks for its documents, and the details of the people picked for it.
export async function loadConfigureDetailsAction(input: ConfigureDetailsInput): Promise<ActionResult<{ values: ConfigureDetails }>> {
  try {
    return { ok: true, values: await loadConfigureDetails(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
