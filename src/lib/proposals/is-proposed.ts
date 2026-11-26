import type { WriteResult } from "./write-result";

// True when the write was sent for approval instead of being applied.
export function isProposed<T>(result: WriteResult<T>): result is Extract<WriteResult<T>, { kind: "proposed" }> {
  return result.kind === "proposed";
}
