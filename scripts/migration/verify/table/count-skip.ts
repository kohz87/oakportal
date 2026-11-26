import type { TableVerification } from "../types";

// Records a source row that the mapping skips, with its reason.
export function countSkip(tv: TableVerification, reason: string): void {
  tv.verifiedSkipped += 1;
  tv.skipReasons[reason] = (tv.skipReasons[reason] ?? 0) + 1;
}
