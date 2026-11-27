import { splitTopLevel } from "./split-top-level";

const UPDATE = /^UPDATE\s+(?:ONLY\s+)?(?:"[^"]+"\.)?"([^"]+)"(?:\s+(?:AS\s+)?\w+)?\s+SET\s+([\s\S]+?)(?:\s+(?:FROM|WHERE)\b[\s\S]*)?$/i;

// The table and the columns an UPDATE statement sets, or null when the statement is not an UPDATE.
export function parseUpdateColumns(statement: string): { table: string; columns: string[] } | null {
  const found = UPDATE.exec(statement);
  if (found === null) return null;
  const columns: string[] = [];
  for (const part of splitTopLevel(found[2])) {
    const name = /^\s*"?([A-Za-z0-9_]+)"?\s*=/.exec(part);
    if (name !== null) columns.push(name[1]);
  }
  return { table: found[1], columns };
}
