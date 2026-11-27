import { isNowDefault } from "./is-now-default";
import type { ColumnDefault } from "./migration-change";
import type { SourceValueKind } from "./source-value-kind";

// The value a column the backup lacks is read as, in the form its kind expects (the same form row_to_json gives): the import
// time for a CURRENT_TIMESTAMP default, and parsed JSON for a json column whose default was written as plain text.
export function resolveFallback(value: ColumnDefault, kind: SourceValueKind | undefined, now: Date): ColumnDefault {
  if (isNowDefault(value)) {
    const iso = now.toISOString();
    if (kind === "timestamp") return iso.replace("T", " ").replace("Z", "");
    if (kind === "timestamptz") return iso;
    if (kind === "date") return iso.slice(0, 10);
    return null;
  }
  if (kind === "json" && typeof value === "string") {
    try {
      return JSON.parse(value) as ColumnDefault;
    } catch {
      return value;
    }
  }
  return value;
}
