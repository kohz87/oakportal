import type { RunRow } from "./wizard-types";

// "3 generated, 1 failed, 2 waiting": the line under the batch.
export function summariseRows(rows: readonly RunRow[]): string {
  const generated = rows.filter((row) => row.status === "GENERATED").length;
  const failed = rows.filter((row) => row.status === "FAILED").length;
  const waiting = rows.filter((row) => row.status === "NOT_STARTED" || row.status === "GENERATING").length;
  const parts = [generated + " generated"];
  if (failed > 0) parts.push(failed + " failed");
  if (waiting > 0) parts.push(waiting + " waiting");
  return parts.join(", ");
}

