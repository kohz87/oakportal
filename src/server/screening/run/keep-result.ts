import type { Ctx } from "@/lib/ctx/types";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { RunTakenError } from "./run-taken-error";
import { saveResult, type ResultToSave } from "./save-result";
import { storeReport } from "./store-report";

// Saves a result with its report. When the report can't be filed the result is kept without it, because the search is paid; a file that no document holds is removed again.
export async function keepResult(ctx: Ctx, result: Omit<ResultToSave, "file"> & { pdf: Uint8Array | null }): Promise<void> {
  const { pdf, ...rest } = result;
  const file = await storeReport(ctx, rest.check.name, pdf);
  try {
    await saveResult(ctx, { ...rest, file });
  } catch (error) {
    if (file) await discardStoredFile(ctx, file);
    if (!file || error instanceof RunTakenError) throw error;
    logger.warn("A Sentroweb report could not be filed", { checkId: rest.check.id, error: errorMessage(error) });
    await saveResult(ctx, { ...rest, file: null });
  }
}
