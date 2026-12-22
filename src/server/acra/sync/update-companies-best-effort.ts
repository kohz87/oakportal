import type { Ctx } from "@/lib/ctx/types";
import { logger } from "@/lib/log/logger";
import { AcraLockLostError } from "./acra-lock-lost-error";
import { acraSyncErrorText } from "./acra-sync-error-text";
import { updateCompaniesFromAcra } from "./update-companies-from-acra";

// A failure in the company update does not fail the sync; the next run catches the companies up. A lost lock still stops the run.
// Returns how many companies changed, or null when the update failed (so the page shows no count rather than a false 0).
export async function updateCompaniesBestEffort(ctx: Ctx, beat: () => Promise<void>, apiKey: string | null): Promise<number | null> {
  try {
    return await updateCompaniesFromAcra(ctx, beat);
  } catch (err) {
    if (err instanceof AcraLockLostError) throw err;
    logger.warn("ACRA sync completed, but company compliance enrichment failed", { workspaceId: ctx.workspaceId, detail: acraSyncErrorText(err, apiKey) });
    return null;
  }
}
