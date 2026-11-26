import { flattenJson } from "./flatten-json";
import { displayLeaf } from "./display-leaf";
import type { DiffRow, FlatLeaf } from "./types";

// The paths that were added, removed or changed between two audit snapshots, sorted by path.
// A missing snapshot (null or undefined, as for a create or a delete) counts as empty.
export function diffJson(before: unknown, after: unknown): DiffRow[] {
  const left = before === null || before === undefined ? new Map<string, FlatLeaf>() : flattenJson(before);
  const right = after === null || after === undefined ? new Map<string, FlatLeaf>() : flattenJson(after);
  const paths = [...new Set([...left.keys(), ...right.keys()])].sort();
  const rows: DiffRow[] = [];
  for (const path of paths) {
    const a = left.get(path);
    const b = right.get(path);
    if (a && b && JSON.stringify(a.value) === JSON.stringify(b.value)) continue;
    const secret = Boolean(a?.secret || b?.secret);
    rows.push({
      path,
      kind: !a ? "added" : !b ? "removed" : "changed",
      before: a ? displayLeaf(a) : null,
      after: b ? displayLeaf(b) : null,
      secret,
    });
  }
  return rows;
}
