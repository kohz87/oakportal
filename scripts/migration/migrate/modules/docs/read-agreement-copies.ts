import type { MigrationContext } from "../../context/types";
import { SOURCE_MONEY } from "../../source-map/source-money";

// Each service's copy of its scope of work, from every agreement of the source workspace: one can name a Word file that no section names any more.
export async function readAgreementCopies(ctx: MigrationContext): Promise<unknown[]> {
  const { table, cols } = SOURCE_MONEY.ServiceAgreementItem;
  const rows = await ctx.source.readTable({
    table,
    columns: [cols.partialContentSnapshot],
    tenant: { column: cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
  });
  return rows.map((row) => row[cols.partialContentSnapshot]);
}
