import type { SourceConnection } from "../../migrate/source/source-connection";
import { SOURCE_MONEY } from "../../migrate/source-map/source-money";

// Chart-of-account codes in use by live accounts in the source (the same query the money module runs first, D-09).
export async function loadLiveAccountCodes(source: SourceConnection, tenantId: string): Promise<string[]> {
  const coa = SOURCE_MONEY.ChartOfAccount;
  const rows = await source.query<{ code: string }>(
    'SELECT "' + coa.cols.code + '" AS code FROM "' + coa.table + '"' +
      ' WHERE ("' + coa.cols.tenantId + '" = $1 OR "' + coa.cols.tenantId + '" IS NULL) AND "' + coa.cols.deletedAt + '" IS NULL',
    [tenantId],
  );
  return rows.map((r) => r.code);
}
