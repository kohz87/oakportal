import type { TableRead } from "../source-port";

// Applies a TableRead's filters to a raw row, before coercion. Filters mean what the SQL in buildTableSelect means.
export function matchesRead(raw: Record<string, unknown>, read: TableRead): boolean {
  const isNull = (column: string): boolean => raw[column] === null || raw[column] === undefined;
  if (read.tenant) {
    const isTenant = raw[read.tenant.column] === read.tenant.tenantId;
    if (!isTenant && !(read.tenant.orNull && isNull(read.tenant.column))) return false;
  }
  for (const [column, expected] of Object.entries(read.equals ?? {})) {
    if (raw[column] !== expected) return false;
  }
  for (const column of read.notNull ?? []) if (isNull(column)) return false;
  for (const column of read.isNull ?? []) if (!isNull(column)) return false;
  return true;
}
