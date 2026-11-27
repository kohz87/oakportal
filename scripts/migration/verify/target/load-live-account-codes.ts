import type { SourcePort } from "../../migrate/source/source-port";
import { SOURCE_MONEY } from "../../migrate/source-map/source-money";

// Chart-of-account codes in use by live accounts in the source (the same read the money module runs first, D-09).
export async function loadLiveAccountCodes(source: SourcePort, tenantId: string): Promise<string[]> {
  const coa = SOURCE_MONEY.ChartOfAccount;
  const rows = await source.readTable({
    table: coa.table,
    columns: [coa.cols.code],
    tenant: { column: coa.cols.tenantId, tenantId, orNull: true },
    isNull: [coa.cols.deletedAt],
  });
  return rows.map((r) => String(r[coa.cols.code]));
}
