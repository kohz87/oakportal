import type { ColumnDefault } from "../migrate/source/backup/migration-change";

// The plain literal in a DEFAULT clause (a number, true or false, or a quoted text, with or without a ::cast).
// Anything else (CURRENT_TIMESTAMP, a function call, an expression) is null: it is not a value a backup can be given.
export function parseDefaultLiteral(text: string): ColumnDefault {
  const value = text.trim().replace(/^\(([\s\S]*)\)$/, "$1").replace(/::[A-Za-z_ "\[\]]+$/, "").trim();
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  const quoted = /^'((?:[^']|'')*)'$/.exec(value);
  return quoted === null ? null : quoted[1].replace(/''/g, "'");
}
