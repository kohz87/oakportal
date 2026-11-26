import type { SourceRow, TableSpec } from "../../migrate/engine/types";
import { checkIdNumber } from "../compare/check-id-number";
import type { Finding } from "../types";

// The ID number of a row: its stored ciphertext is decrypted and checked against the source. The hash and the masked
// parts are compared as ordinary fields.
export function checkRowIdNumbers(
  spec: TableSpec,
  row: SourceRow,
  expected: Record<string, unknown>,
  target: Record<string, unknown>,
  rowId: string,
): Finding[] {
  const findings: Finding[] = [];
  for (const rule of (spec.rules ?? []).filter((r) => r.to === "idNumberEncrypted")) {
    const finding = checkIdNumber(spec.target, rowId, row[rule.from ?? rule.to], expected.idNumberEncrypted === null, {
      idNumberEncrypted: target.idNumberEncrypted,
      idNumberHash: target.idNumberHash,
    });
    if (finding) findings.push(finding);
  }
  return findings;
}
