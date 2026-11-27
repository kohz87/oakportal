import type { ColumnDefault } from "../migrate/source/backup/migration-change";
import { NOW_DEFAULT } from "../migrate/source/backup/now-default";

const NOW = /^(?:CURRENT_TIMESTAMP(?:\(\d\))?|LOCALTIMESTAMP|CURRENT_DATE|now\(\s*\)|statement_timestamp\(\s*\)|transaction_timestamp\(\s*\))$/i;

// The value in a DEFAULT clause: a number, true or false, a quoted text (with or without a ::cast), a JSON text cast to json or
// jsonb (parsed, so '[]'::jsonb is the array []), ARRAY[]::T[] (an empty array), NULL, or CURRENT_TIMESTAMP and now() (the
// NOW_DEFAULT marker). undefined means an expression the importer cannot evaluate (a function call, a non-empty array).
export function parseDefaultLiteral(text: string): ColumnDefault | undefined {
  const outer = text.trim().replace(/^\(([\s\S]*)\)$/, "$1").trim();
  const isJson = /::\s*jsonb?\s*$/i.test(outer);
  const value = outer.replace(/(?:::[A-Za-z_ "\[\]]+)+$/, "").trim();
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  if (/^null$/i.test(value)) return null;
  if (/^ARRAY\[\s*\]$/i.test(value)) return [];
  if (NOW.test(value)) return NOW_DEFAULT;
  const quoted = /^'((?:[^']|'')*)'$/.exec(value);
  if (quoted === null) return undefined;
  const textValue = quoted[1].replace(/''/g, "'");
  if (!isJson) return textValue;
  try {
    return JSON.parse(textValue) as ColumnDefault;
  } catch {
    return undefined;
  }
}
