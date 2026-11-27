import { db } from "@/lib/db/client";
import type { OakcloudImportRow } from "./import-record-types";

// The import that still holds this stored file, if any. Used so one file is never two imports.
export async function findImportByStoredPath(storedPath: string): Promise<OakcloudImportRow | null> {
  return db.oakcloudImport.findFirst({ where: { storedPath } });
}
