import type { Finding } from "../types";

// Extra workspace rows are listed for a person to look at. Every other finding is a failure.
export function isUnexpected(finding: Finding): boolean {
  return finding.kind !== "extra-in-target";
}
