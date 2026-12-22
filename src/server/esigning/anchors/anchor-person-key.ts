// The person a repeated section's row is about. One person can have several rows (two shareholdings): "contact:a", then "contact:a#2".
export function anchorPersonKey(rowKey: string): string {
  return rowKey.replace(/#\d+$/, "");
}
