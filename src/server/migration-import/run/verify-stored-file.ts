import { stat } from "node:fs/promises";
import { ValidationError } from "@/lib/errors";
import type { OakcloudImportRow } from "../record/import-record-types";
import { resolveImportFile } from "../upload/resolve-import-file";

// The stored file must still be there and be the size that was checked. (A full re-hash of a large backup is not repeated here.)
export async function verifyStoredFile(row: OakcloudImportRow): Promise<void> {
  if (row.storedPath === null) throw new ValidationError("The backup file has been removed. Upload or pick it again.");
  const info = await stat(resolveImportFile(row.storedPath)).catch(() => null);
  if (!info || info.size !== Number(row.sizeBytes)) {
    throw new ValidationError("The backup file is missing or has changed. Upload or pick it again.");
  }
}
