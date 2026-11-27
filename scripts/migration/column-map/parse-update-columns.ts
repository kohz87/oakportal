import { sliceFromTopLevelUpdate } from "./slice-from-top-level-update";
import { splitTopLevel } from "./split-top-level";

// The table may be quoted or not, and may carry a schema ("public"."t", public.t, public."t"); the schema is dropped.
const UPDATE = /^UPDATE\s+(?:ONLY\s+)?(?:(?:"[^"]+"|\w+)\.)?(?:"([^"]+)"|(\w+))(?:\s+(?:AS\s+)?(?!SET\b)\w+)?\s+SET\s+([\s\S]+?)(?:\s+(?:FROM|WHERE)\b[\s\S]*)?$/i;

// The table and the columns an UPDATE statement sets, or null when the statement is not an UPDATE.
export function parseUpdateColumns(statement: string): { table: string; columns: string[] } | null {
  const found = UPDATE.exec(sliceFromTopLevelUpdate(statement));
  if (found === null) return null;
  const columns: string[] = [];
  for (const part of splitTopLevel(found[3])) {
    const name = /^\s*"?([A-Za-z0-9_]+)"?\s*=/.exec(part);
    if (name !== null) columns.push(name[1]);
  }
  return { table: found[1] ?? found[2], columns };
}
