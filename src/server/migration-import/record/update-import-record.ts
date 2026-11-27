import type { Prisma } from "@/generated/prisma/client";
import type { ImportDb } from "./import-db";
import type { OakcloudImportRow } from "./import-record-types";

// Plain update by id. Status moves go through claimImportRun or a finish step, never through this on its own.
export async function updateImportRecord(
  tx: ImportDb,
  id: string,
  data: Prisma.OakcloudImportUncheckedUpdateInput,
): Promise<OakcloudImportRow> {
  return tx.oakcloudImport.update({ where: { id }, data });
}
