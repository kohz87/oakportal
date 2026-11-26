// The source connection runs one SELECT at a time. A semicolon is refused because a query sent without parameters uses
// the simple protocol, where "SELECT 1; COMMIT; ..." would run several statements and could end the read-only transaction.
export function assertSingleSelect(sql: string): void {
  if (!/^\s*SELECT\b/i.test(sql)) throw new Error("The source connection only runs SELECT statements.");
  if (sql.includes(";")) throw new Error("The source connection runs one statement at a time; a semicolon is not allowed.");
}
