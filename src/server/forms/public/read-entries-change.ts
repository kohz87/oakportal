import type { EntriesChange } from "./apply-entries-change";

// The button the person pressed: "add:<start key>" or "remove:<start key>:<entry>". Anything else is no change (null).
export function readEntriesChange(action: string): EntriesChange | null {
  const add = /^add:([^:]+)$/.exec(action);
  if (add) return { kind: "add", startKey: add[1]! };
  const remove = /^remove:([^:]+):(\d+)$/.exec(action);
  if (remove) return { kind: "remove", startKey: remove[1]!, index: parseInt(remove[2]!, 10) };
  return null;
}
