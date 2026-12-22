import type { SourceMap } from "../../scripts/migration/migrate/source-map/source-map-types";
import type { SourcePort, TableRead } from "../../scripts/migration/migrate/source/source-port";

// A source over rows held in memory. Rows are written under the importer's field names and returned under the Oakcloud column
// names of the map, as the backup would return them. A field a row does not give is left out, so the column default applies. A table with no rows reads as empty.
export function fakeSourcePort(map: SourceMap, rowsByModel: Record<string, Record<string, unknown>[]>): SourcePort {
  return {
    kind: "backup",
    async readTable(read: TableRead) {
      const entry = Object.entries(map).find(([, e]) => e.table === read.table);
      if (!entry) return [];
      const [model, { cols }] = entry;
      const rows = (rowsByModel[model] ?? []).map((row) => Object.fromEntries(Object.entries(cols).map(([field, col]) => [col, row[field]])));
      const tenant = read.tenant;
      return rows.filter((row) => tenant === undefined || row[tenant.column] === tenant.tenantId || (tenant.orNull && row[tenant.column] === null));
    },
    openSecret: () => {
      throw new Error("no secrets");
    },
    close: () => Promise.resolve(),
  };
}
