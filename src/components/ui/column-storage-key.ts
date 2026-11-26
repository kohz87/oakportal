// The localStorage key that holds the visible columns of one table.
export function columnStorageKey(tableId: string): string {
  return "oakportal.columns." + tableId;
}
