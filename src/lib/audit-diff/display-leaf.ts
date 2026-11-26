import { formatDiffValue } from "./format-diff-value";
import type { FlatLeaf } from "./types";

// The text shown for one leaf: a secret value is always "[redacted]".
export function displayLeaf(leaf: FlatLeaf): string {
  return leaf.secret ? "[redacted]" : formatDiffValue(leaf.value);
}
