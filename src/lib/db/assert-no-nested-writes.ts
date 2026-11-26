import { ValidationError } from "@/lib/errors";
import { hasNestedWriteKey } from "./has-nested-write-key";
import { isRecord } from "./is-record";

// Rejects nested writes (relation create/connect/update/delete, ...) in create or update data.
// Keys listed in allowJsonKeys are Json columns, so their object values are plain data and are not checked.
export function assertNoNestedWrites(model: string, data: unknown, allowJsonKeys: readonly string[] = []): void {
  if (!isRecord(data)) return;
  for (const [key, value] of Object.entries(data)) {
    if (allowJsonKeys.includes(key)) continue;
    if (!isRecord(value) && !Array.isArray(value)) continue;
    if (hasNestedWriteKey(value)) {
      throw new ValidationError(`Nested writes are not allowed on ${model}: "${key}"`, {
        [key]: ["Nested writes are not allowed here; write the related record separately."],
      });
    }
  }
}
