import { isRecord } from "./is-record";
import { NESTED_WRITE_KEYS } from "./nested-write-keys";

export function hasNestedWriteKey(value: unknown): boolean {
  const items = Array.isArray(value) ? value : [value];
  return items.some(
    (item) => isRecord(item) && NESTED_WRITE_KEYS.some((key) => Object.prototype.hasOwnProperty.call(item, key)),
  );
}
