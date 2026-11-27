import { parseUpdateColumns } from "./parse-update-columns";
import { stripSqlComments } from "./strip-sql-comments";

const UPDATE_SET = /\bUPDATE\s+(?:ONLY\s+)?[\w".]+(?:\s+(?:AS\s+)?(?!SET\b)\w+)?\s+SET\b/gi;

// How many UPDATE ... SET statements a migration holds that the backfill detection did not see (for example one inside a
// DO $$ block). The generator lists such migrations for review, so a backfilled column is never taken for a plain default.
export function countUnparsedUpdates(sql: string): number {
  const text = stripSqlComments(sql);
  const found = (text.match(UPDATE_SET) ?? []).length;
  const parsed = text.split(";").filter((statement) => parseUpdateColumns(statement.trim()) !== null).length;
  return Math.max(0, found - parsed);
}
