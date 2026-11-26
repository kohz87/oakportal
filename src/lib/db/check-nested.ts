import { assertNoNestedWrites } from "./assert-no-nested-writes";
import { JSON_FIELDS } from "./scope-operation-constants";

export function checkNested(model: string, data: unknown): void {
  const rows = Array.isArray(data) ? data : [data];
  for (const row of rows) assertNoNestedWrites(model, row, JSON_FIELDS[model] ?? []);
}
