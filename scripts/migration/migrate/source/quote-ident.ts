// Quotes an identifier the way Postgres expects it.
export function quoteIdent(name: string): string {
  return '"' + name.replace(/"/g, '""') + '"';
}
