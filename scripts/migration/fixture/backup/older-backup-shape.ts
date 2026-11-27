import { MIGRATION_CHANGES } from "../../migrate/source/backup/migration-changes";

export interface OlderBackupShape {
  /** Tables the omitted migrations create: the older Oakcloud has none of them. */
  omitTables: Set<string>;
  /** Table -> columns the omitted migrations add: the older Oakcloud's rows have none of them. */
  omitColumns: Map<string, string[]>;
}

// What a backup from an Oakcloud without the given migrations lacks. Renames and drops are not replayed (test use only).
export function olderBackupShape(omitMigrations: readonly string[]): OlderBackupShape {
  const shape: OlderBackupShape = { omitTables: new Set(), omitColumns: new Map() };
  for (const name of omitMigrations) {
    const change = Object.prototype.hasOwnProperty.call(MIGRATION_CHANGES, name) ? MIGRATION_CHANGES[name] : undefined;
    if (change === undefined) continue;
    for (const table of change.createsTables) shape.omitTables.add(table);
    for (const [table, columns] of Object.entries(change.addsColumns)) {
      shape.omitColumns.set(table, [...(shape.omitColumns.get(table) ?? []), ...Object.keys(columns)]);
    }
  }
  return shape;
}
