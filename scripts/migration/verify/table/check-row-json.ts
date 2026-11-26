import type { TargetColumn } from "../../migrate/engine/target-columns";
import { jsonHasNricShape } from "../compare/json-has-nric-shape";
import type { Finding } from "../types";

// S6: a migrated JSON column must not hold an NRIC/FIN-shaped string. The finding names the column, never the value.
export function checkRowJson(
  table: string,
  id: string,
  cols: Map<string, TargetColumn>,
  target: Record<string, unknown>,
): Finding[] {
  const findings: Finding[] = [];
  for (const col of cols.values()) {
    if (!col.dataType.startsWith("json") || !jsonHasNricShape(target[col.name])) continue;
    findings.push({
      table,
      id,
      field: col.name,
      kind: "sensitive",
      source: null,
      target: "[masked]",
      note: "an NRIC/FIN-shaped string is stored in this JSON column (value not shown)",
    });
  }
  return findings;
}
