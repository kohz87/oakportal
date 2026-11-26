import type { TargetColumn } from "./target-columns";

// S3: a row that was soft-deleted in Oakcloud gets deletedAt = the migration run time, so staff have the full 30 days in
// the recycle bin before the nightly purge. Returns the original deletion time (kept in the report), or null when the row
// was not deleted or the model has no deletedAt.
export function moveToBin(data: Record<string, unknown>, cols: Map<string, TargetColumn>, runAt: Date): Date | null {
  if (!cols.has("deletedAt")) return null;
  const original = data.deletedAt;
  if (original === null || original === undefined) return null;
  data.deletedAt = runAt;
  const when = original instanceof Date ? original : new Date(String(original));
  return Number.isNaN(when.getTime()) ? runAt : when;
}
