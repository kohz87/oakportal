import type { TargetColumn } from "../../migrate/engine/target-columns";
import { jsonHasNricShape } from "../compare/json-has-nric-shape";

// How many JSON columns of one migrated row hold an NRIC/FIN-shaped string. JSON is kept as imported (the app masks it on
// display), so this is only counted, never a failure. Values are never shown.
export function countRowJsonIdNumbers(cols: Map<string, TargetColumn>, target: Record<string, unknown>): number {
  let count = 0;
  for (const col of cols.values()) {
    if (col.dataType.startsWith("json") && jsonHasNricShape(target[col.name])) count += 1;
  }
  return count;
}
