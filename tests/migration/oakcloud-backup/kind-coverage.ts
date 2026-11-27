import { SOURCE_COLUMN_KINDS } from "../../../scripts/migration/migrate/source/backup/source-column-types";
import type { SourceValueKind } from "../../../scripts/migration/migrate/source/backup/source-value-kind";

// One table per value kind the migrator can meet, plus tenants and users, so the parity check covers every coercion.
export function tablesCoveringKinds(): string[] {
  const wanted: SourceValueKind[] = ["enumArray", "numeric", "bigint", "date", "json", "timestamp", "timestamptz", "bool"];
  const chosen = new Set<string>(["tenants", "users"]);
  for (const kind of wanted) {
    const table = Object.keys(SOURCE_COLUMN_KINDS).find((name) => Object.values(SOURCE_COLUMN_KINDS[name]).includes(kind));
    if (table !== undefined) chosen.add(table);
  }
  return [...chosen];
}
