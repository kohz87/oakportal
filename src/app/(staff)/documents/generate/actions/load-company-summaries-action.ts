"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { loadCompanySummaries, type CompanySummary } from "@/server/generation/sources/load-company-summaries";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The main details of the companies picked in Shared setup, by company.
export async function loadCompanySummariesAction(input: { companyIds: string[] }): Promise<ActionResult<{ values: Record<string, CompanySummary> }>> {
  try {
    return { ok: true, values: await loadCompanySummaries(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
