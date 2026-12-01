import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import type { TemplateAssetRef } from "@/server/migration-import/template-files/template-file-types";
import type { MigrationContext } from "../../context/types";
import { SOURCE_DOCS_MORE } from "../../source-map/source-docs-more";

// The Word file each generated document of the source workspace points at (metadata.oakDocGenerated), each tied to its own document.
export async function readGeneratedDocumentAssets(ctx: MigrationContext): Promise<TemplateAssetRef[]> {
  const spec = SOURCE_DOCS_MORE.GeneratedDocument;
  const rows = await ctx.source.readTable({
    table: spec.table,
    columns: [spec.cols.id, spec.cols.metadata],
    tenant: { column: spec.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
  });
  return rows.flatMap((row) => {
    let metadata = row[spec.cols.metadata];
    if (typeof metadata === "string") {
      try {
        metadata = JSON.parse(metadata);
      } catch {
        return [];
      }
    }
    return collectGeneratedAssets(String(row[spec.cols.id]), metadata);
  });
}
