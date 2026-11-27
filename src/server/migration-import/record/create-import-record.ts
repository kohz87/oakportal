import type { Prisma } from "@/generated/prisma/client";
import type { ImportDb } from "./import-db";
import type { OakcloudImportRow } from "./import-record-types";

// Creates the row for a file that is stored and checked. Callers pass the transaction that also writes the audit entry.
export async function createImportRecord(tx: ImportDb, data: Prisma.OakcloudImportUncheckedCreateInput): Promise<OakcloudImportRow> {
  return tx.oakcloudImport.create({ data });
}
