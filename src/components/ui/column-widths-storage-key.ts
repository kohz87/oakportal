// The localStorage key that holds the resized column widths of one table. It sits beside the visible-columns key
// (column-storage-key.ts), so the two never collide.
export function columnWidthsStorageKey(tableId: string): string {
  return "oakportal.colwidths." + tableId;
}
