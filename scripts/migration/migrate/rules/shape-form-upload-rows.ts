import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";

// Oakcloud names the form field an upload belongs to by its id; Oakportal keeps the field's key. The key is looked up from the form fields.
export async function shapeFormUploadRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const fields = await ctx.source.readTable({
    table: "form_fields",
    columns: ["id", "field_key"],
    tenant: { column: "tenant_id", tenantId: ctx.sourceTenantId, orNull: false },
  });
  const keyOf = new Map(fields.map((f) => [String(f.id), String(f.field_key)]));
  return rows.map((row) => ({ ...row, fieldKey: row.fieldId === null || row.fieldId === undefined ? null : (keyOf.get(String(row.fieldId)) ?? null) }));
}
