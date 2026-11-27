import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { SOURCE_DOCS } from "../source-map/source-docs";
import { scrubSensitiveJson } from "../transform/scrub-sensitive-json";
import { isNewerExtraction } from "./is-newer-extraction";

// Oakcloud keeps every extraction attempt per processing document. Oakportal keeps one row per document, so only the
// latest extraction of each vault document is carried (MAPPING step 44), reshaped to Oakportal's columns.
export async function shapeExtractionRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const p = SOURCE_DOCS.ProcessingDocument;
  const owners = await ctx.source.readTable({
    table: p.table,
    columns: [p.cols.id, p.cols.documentId],
    tenant: { column: p.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
  });
  const documentOf = new Map(owners.map((r) => [String(r[p.cols.id]), String(r[p.cols.documentId])]));
  const latest = new Map<string, SourceRow>();
  for (const row of rows) {
    const documentId = documentOf.get(String(row.processingDocumentId));
    if (documentId === undefined) continue;
    const current = latest.get(documentId);
    if (current === undefined || isNewerExtraction(row, current)) latest.set(documentId, row);
  }
  return [...latest.entries()].map(([documentId, row]) => ({
    id: row.id,
    documentId,
    provider: row.provider,
    model: row.model,
    status: "SUCCEEDED",
    extractedFields: scrubSensitiveJson(row.rawJson),
    confidence: row.overallConfidence,
    completedAt: row.createdAt,
    createdAt: row.createdAt,
  }));
}
