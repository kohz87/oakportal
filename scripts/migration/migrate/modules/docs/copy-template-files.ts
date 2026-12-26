import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { collectAgreementAssets } from "@/server/migration-import/template-files/collect-agreement-assets";
import { copyTemplateAssets } from "@/server/migration-import/template-files/copy-template-assets";
import { describeTemplateFileCounts } from "@/server/migration-import/template-files/describe-template-file-counts";
import type { MigrationContext, MigrationWarning } from "../../context/types";
import { readAgreementCopies } from "./read-agreement-copies";
import { readGeneratedDocumentAssets } from "./read-generated-document-assets";
import { readTemplateContentJson } from "./read-template-content-json";

// Oakcloud keeps each Word template's file, the ones only an agreement still names, and each generated document's Word file, in storage under the key its record names, so the file
// is copied to exactly that key (never overwriting a file already there, and only when its SHA-256 and size match the record; a generated
// document's file only into its own document's folder). A preview checks and writes nothing.
// Returns a warning for each kind of file when any could not be copied, otherwise nothing.
export async function copyTemplateFiles(ctx: MigrationContext): Promise<MigrationWarning[]> {
  const provider = getStorageProvider();
  const verb = ctx.dryRun ? "would be copied" : "copied";
  const templates = await copyTemplateAssets({ contentJsons: await readTemplateContentJson(ctx), extraAssets: (await readAgreementCopies(ctx)).flatMap(collectAgreementAssets), workspaceId: ctx.workspaceId, files: ctx.files, provider, dryRun: ctx.dryRun });
  const generated = await copyTemplateAssets({ contentJsons: [], extraAssets: await readGeneratedDocumentAssets(ctx), workspaceId: ctx.workspaceId, files: ctx.files, provider, dryRun: ctx.dryRun });
  const unfinished = (counts: typeof templates) => counts.missing + counts.tooLarge + counts.mismatch + counts.refused > 0;
  const warnings: MigrationWarning[] = [];
  if (unfinished(templates)) warnings.push({ module: "docs", table: "DocumentTemplate", sourceId: null, message: describeTemplateFileCounts(templates, verb) });
  if (unfinished(generated)) {
    warnings.push({ module: "docs", table: "GeneratedDocument", sourceId: null, message: describeTemplateFileCounts(generated, verb, "Generated documents' Word files", "the document's own folder") });
  }
  return warnings;
}
