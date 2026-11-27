import type { TableRead } from "../source-port";

// Every column a read touches: returned, filtered on or sorted by. Each one is checked against the manifest.
export function neededColumns(read: TableRead): string[] {
  const names = new Set<string>(read.columns);
  if (read.tenant) names.add(read.tenant.column);
  for (const column of Object.keys(read.equals ?? {})) names.add(column);
  for (const column of read.notNull ?? []) names.add(column);
  for (const column of read.isNull ?? []) names.add(column);
  for (const column of read.orderBy ?? []) names.add(column);
  return [...names];
}
