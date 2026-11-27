import { Prisma, type OakcloudImportStatus } from "@/generated/prisma/client";
import type { ImportDb } from "./import-db";

// Moves a row into a running state, only if it is still in one of the allowed states. Returns false when it was not.
export async function claimImportRun(
  tx: ImportDb,
  input: { id: string; from: readonly OakcloudImportStatus[]; to: "PREVIEWING" | "IMPORTING"; importedById?: string | null },
): Promise<boolean> {
  const result = await tx.oakcloudImport.updateMany({
    where: { id: input.id, status: { in: [...input.from] } },
    data: { status: input.to, startedAt: new Date(), finishedAt: null, progressJson: Prisma.DbNull, errorCode: null, runNotes: [], ...(input.to === "IMPORTING" ? { importedById: input.importedById ?? null } : {}) },
  });
  return result.count === 1;
}
