import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { copyTemplateAssets } from "@/server/migration-import/template-files/copy-template-assets";
import { describeTemplateFileCounts } from "@/server/migration-import/template-files/describe-template-file-counts";
import type { MigrationContext, MigrationWarning } from "../../context/types";
import { readTemplateContentJson } from "./read-template-content-json";

// Oakcloud keeps each Word template's file in storage under the key its record names, so the file is copied to exactly that key
// (never overwriting a file already there, and only when its SHA-256 and size match the record). A preview checks and writes nothing.
// Returns a warning when any file could not be copied, otherwise nothing.
export async function copyTemplateFiles(ctx: MigrationContext): Promise<MigrationWarning[]> {
  const counts = await copyTemplateAssets({
    contentJsons: await readTemplateContentJson(ctx),
    workspaceId: ctx.workspaceId,
    files: ctx.files,
    provider: getStorageProvider(),
    dryRun: ctx.dryRun,
  });
  if (counts.missing + counts.tooLarge + counts.mismatch + counts.refused === 0) return [];
  const message = describeTemplateFileCounts(counts, ctx.dryRun ? "would be copied" : "copied");
  return [{ module: "docs", table: "DocumentTemplate", sourceId: null, message }];
}
