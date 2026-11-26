import type { Finding } from "../types";

// The finding for an ID number that does not match. Neither value is shown.
export function idFinding(table: string, id: string, note: string): Finding {
  return { table, id, field: "idNumber", kind: "mismatch", source: "[masked]", target: "[masked]", note };
}
