import { db } from "@/lib/db/client";
import type { OakcloudImportRow } from "./import-record-types";

// The newest import on this install, or null. Shown on the import page.
export async function latestImportRecord(): Promise<OakcloudImportRow | null> {
  return db.oakcloudImport.findFirst({ orderBy: { createdAt: "desc" } });
}
