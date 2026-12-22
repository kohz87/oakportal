// The form of a UEN that two records are compared by: without spaces, in capitals. Two UENs with the same key are the same company.
// Compare UENs by this, never as typed: rows saved before the company form cleaned them, or written around it, keep their own spelling.
export function uenKey(uen: string): string {
  return uen.replace(/\s/g, "").toUpperCase();
}
