// A table or column name that goes into SQL text. Names come from the database catalog, never from a person; this is a second guard.
export function purgeQuote(name: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error("Unexpected table or column name in the schema");
  return '"' + name + '"';
}
