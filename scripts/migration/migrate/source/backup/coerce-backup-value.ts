import { encodePgArrayLiteral } from "./encode-pg-array-literal";
import type { SourceValueKind } from "./source-value-kind";

// Turns one row_to_json value into the value pg's driver returns for the same column, so both sources look alike.
export function coerceBackupValue(value: unknown, kind: SourceValueKind): unknown {
  if (value === null || value === undefined) return null;
  if (kind === "timestamp") return new Date(String(value).replace(" ", "T") + "Z");
  if (kind === "timestamptz") return new Date(String(value));
  if (kind === "bigint" || kind === "numeric") return typeof value === "number" ? String(value) : value;
  if (kind === "bytea") return Buffer.from(String(value).replace(/^\\x/, ""), "hex");
  if (kind === "bigintArray" || kind === "numericArray") {
    return (value as unknown[]).map((item) => (typeof item === "number" ? String(item) : item));
  }
  if (kind === "enumArray") return encodePgArrayLiteral(value as unknown[]);
  return value;
}
