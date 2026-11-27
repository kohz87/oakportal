import type { MigrationChange } from "../migrate/source/backup/migration-change";
import { parseDefaultLiteral } from "./parse-default-literal";
import { splitTopLevel } from "./split-top-level";
import { stripSqlComments } from "./strip-sql-comments";

const NAME = '(?:"[^"]+"\\.)?"([^"]+)"';
const CREATE = new RegExp("^CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?" + NAME, "i");
const ALTER = new RegExp("^ALTER\\s+TABLE\\s+(?:ONLY\\s+)?(?:IF\\s+EXISTS\\s+)?" + NAME + "([\\s\\S]*)$", "i");
const DROP_TABLE = /^DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?([\s\S]*?)(?:\s+(?:CASCADE|RESTRICT))?$/i;
const ADD_COLUMN = /^ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?"([^"]+)"\s+([\s\S]*)$/i;
const DROP_COLUMN = /^DROP\s+COLUMN\s+(?:IF\s+EXISTS\s+)?"([^"]+)"/i;
const RENAME_COLUMN = /^RENAME\s+COLUMN\s+"([^"]+)"\s+TO\s+"([^"]+)"/i;
const RENAME_TABLE = /^RENAME\s+TO\s+"([^"]+)"/i;
const DEFAULT = /\bDEFAULT\s+([\s\S]+?)(?:\s+(?:NOT\s+NULL|NULL|CONSTRAINT|REFERENCES|CHECK|UNIQUE|PRIMARY|GENERATED)\b[\s\S]*)?$/i;

// The tables and columns one Oakcloud migration.sql creates, adds, renames and drops. Reads the text only; runs nothing.
// Handles CREATE TABLE, ALTER TABLE ... ADD/DROP/RENAME COLUMN and RENAME TO, and DROP TABLE, with or without a schema
// prefix, IF [NOT] EXISTS and CASCADE. Comments are ignored (migrations carry rollback notes that must not count).
export function parseMigrationSql(sql: string): MigrationChange {
  const change: MigrationChange = { createsTables: [], addsColumns: {}, renamesColumns: [], renamesTables: [], dropsColumns: {}, dropsTables: [] };
  const alters: Array<{ table: string; clause: string }> = [];
  for (const raw of stripSqlComments(sql).split(";")) {
    const statement = raw.trim();
    const created = CREATE.exec(statement);
    if (created !== null) {
      change.createsTables.push(created[1]);
      continue;
    }
    const altered = ALTER.exec(statement);
    if (altered !== null) {
      for (const clause of splitTopLevel(altered[2])) alters.push({ table: altered[1], clause: clause.trim() });
      continue;
    }
    const dropped = DROP_TABLE.exec(statement);
    if (dropped !== null && /^DROP\s+TABLE/i.test(statement)) {
      for (const name of dropped[1].matchAll(/(?:"[^"]+"\.)?"([^"]+)"/g)) change.dropsTables.push(name[1]);
    }
  }
  for (const { table, clause } of alters) {
    const add = ADD_COLUMN.exec(clause);
    const drop = DROP_COLUMN.exec(clause);
    const renameColumn = RENAME_COLUMN.exec(clause);
    const renameTable = RENAME_TABLE.exec(clause);
    if (add !== null && !change.createsTables.includes(table)) {
      const literal = DEFAULT.exec(add[2]);
      (change.addsColumns[table] ??= {})[add[1]] = literal === null ? null : parseDefaultLiteral(literal[1]);
    } else if (drop !== null) (change.dropsColumns[table] ??= []).push(drop[1]);
    else if (renameColumn !== null) change.renamesColumns.push({ table, from: renameColumn[1], to: renameColumn[2] });
    else if (renameTable !== null) change.renamesTables.push({ from: table, to: renameTable[1] });
  }
  return change;
}
