import type { SourceRow } from "../engine/types";

// True when extraction row a is newer than b (by creation time, then id).
export function isNewerExtraction(a: SourceRow, b: SourceRow): boolean {
  const at = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
  const bt = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
  return at !== bt ? at > bt : String(a.id) > String(b.id);
}
