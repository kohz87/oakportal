import type { Finding } from "../types";
import { isUnexpected } from "./is-unexpected";

// 1 when any finding is unexpected (including a check that could not run), otherwise 0.
export function exitCodeFor(findings: Finding[]): number {
  return findings.some(isUnexpected) ? 1 : 0;
}
