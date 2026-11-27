import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";

// Oakcloud's vault document has only a free-text type; its category and sub-category sit on the current revision of the
// document's processing record. They are copied onto the Oakportal document. A backup that cannot give them (an older Oakcloud
// without the tenant column on processing documents) leaves them empty and says so, instead of stopping the import.
export async function shapeDocumentRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  try {
    const processing = await ctx.source.readTable({
      table: "processing_documents",
      columns: ["document_id", "current_revision_id"],
      tenant: { column: "tenant_id", tenantId: ctx.sourceTenantId, orNull: false },
    });
    const revisions = await ctx.source.readTable({ table: "document_revisions", columns: ["id", "document_category", "document_sub_category"] });
    const byRevision = new Map(revisions.map((r) => [String(r.id), r]));
    const byDocument = new Map<string, Record<string, unknown>>();
    for (const p of processing) {
      const revision = p.current_revision_id === null ? undefined : byRevision.get(String(p.current_revision_id));
      if (revision !== undefined) byDocument.set(String(p.document_id), revision);
    }
    return rows.map((row) => {
      const revision = byDocument.get(String(row.id));
      return { ...row, category: revision?.document_category ?? null, subCategory: revision?.document_sub_category ?? null };
    });
  } catch {
    if (!ctx.reported.has("Document.category")) {
      ctx.reported.add("Document.category");
      ctx.warnings.push({ module: "docs", table: "Document", sourceId: null, message: "category and sub-category could not be read from the backup's revisions; left empty" });
    }
    return rows;
  }
}
