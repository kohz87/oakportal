import { db } from "@/lib/db/client";
import type { OakcloudImportRow } from "./import-record-types";

// Install-wide lookup by id. The caller must have passed assertOakcloudImportAccess first.
export async function findImportRecord(id: string): Promise<OakcloudImportRow | null> {
  return db.oakcloudImport.findUnique({ where: { id } });
}
