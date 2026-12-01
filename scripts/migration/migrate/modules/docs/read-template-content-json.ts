import type { MigrationContext } from "../../context/types";
import { SOURCE_DOCS } from "../../source-map/source-docs";

// The editor JSON of every template and partial of the source workspace (deleted ones too: their files are kept as well).
export async function readTemplateContentJson(ctx: MigrationContext): Promise<unknown[]> {
  const values: unknown[] = [];
  for (const spec of [SOURCE_DOCS.DocumentTemplate, SOURCE_DOCS.TemplatePartial]) {
    const rows = await ctx.source.readTable({
      table: spec.table,
      columns: [spec.cols.contentJson],
      tenant: { column: spec.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
    });
    for (const row of rows) values.push(row[spec.cols.contentJson]);
  }
  return values;
}
