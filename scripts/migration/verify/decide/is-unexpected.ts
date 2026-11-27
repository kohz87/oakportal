import type { Finding } from "../types";

// Extra workspace rows and the per-table count of JSON values that hold an ID number (the app masks them on display) are
// listed for a person to look at. Every other finding is a failure.
export function isUnexpected(finding: Finding): boolean {
  return finding.kind !== "extra-in-target" && finding.kind !== "sensitive";
}
