import type { TableRead } from "./source-port";
import { quoteIdent } from "./quote-ident";

// Builds the single SELECT the pg source runs for a TableRead. Values are bound as parameters, never spliced in.
export function buildTableSelect(read: TableRead): { sql: string; params: unknown[] } {
  const params: unknown[] = [];
  const where: string[] = [];
  const bind = (value: unknown): string => {
    params.push(value);
    return "$" + String(params.length);
  };
  if (read.tenant) {
    const column = quoteIdent(read.tenant.column);
    const tenant = bind(read.tenant.tenantId);
    where.push(read.tenant.orNull ? "(" + column + " = " + tenant + " OR " + column + " IS NULL)" : column + " = " + tenant);
  }
  for (const [column, value] of Object.entries(read.equals ?? {})) where.push(quoteIdent(column) + " = " + bind(value));
  for (const column of read.notNull ?? []) where.push(quoteIdent(column) + " IS NOT NULL");
  for (const column of read.isNull ?? []) where.push(quoteIdent(column) + " IS NULL");
  const select = read.columns.map(quoteIdent).join(", ");
  const order = (read.orderBy ?? []).map(quoteIdent).join(", ");
  const sql =
    "SELECT " + select + " FROM " + quoteIdent(read.table) +
    (where.length > 0 ? " WHERE " + where.join(" AND ") : "") +
    (order !== "" ? " ORDER BY " + order : "");
  return { sql, params };
}
