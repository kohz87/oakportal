import type { StoredFile } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { storeFile } from "@/lib/storage/store-file";

// Keeps Sentroweb's report of one name in the storage, or gives null when there is none or it can't be kept.
export async function storeReport(ctx: Ctx, name: string, pdf: Uint8Array | null): Promise<StoredFile | null> {
  if (!pdf) return null;
  const plainName = name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ").trim().slice(0, 150);
  try {
    return await storeFile(ctx, { name: "Sentroweb " + singaporeDayKey(new Date()) + " " + plainName + ".pdf", mimeType: "application/pdf", bytes: pdf });
  } catch (error) {
    logger.warn("A Sentroweb report could not be stored", { error: errorMessage(error) });
    return null;
  }
}
