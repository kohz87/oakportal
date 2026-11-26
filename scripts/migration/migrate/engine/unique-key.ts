import type { TableSpec } from "./types";

export function uniqueKey(spec: TableSpec, fields: string[], data: Record<string, unknown>): string | null {
  const values = fields.map((f) => data[f]);
  if (values.some((v) => v === null || v === undefined)) return null;
  const json = JSON.stringify(values, (_k, v: unknown) => (typeof v === "bigint" ? v.toString() : v));
  return spec.target + "|" + fields.join(",") + "|" + json;
}
