import type { SourceValueKind } from "../migrate/source/backup/source-value-kind";
import { EXCLUDED_TABLES } from "../migrate/source/backup/excluded-tables";
import { mappedName } from "./mapped-name";
import { parseFieldLine } from "./parse-field-line";
import { prismaFieldKind } from "./prisma-field-kind";
import { readBlocks } from "./read-blocks";

// Table name -> column name -> kind, from Oakcloud's schema.prisma text, without the tables Oakcloud leaves out of a backup. Sorted by table name; columns keep schema order.
export function buildColumnMap(schemaText: string): Record<string, Record<string, SourceValueKind>> {
  const blocks = readBlocks(schemaText);
  const enums = new Set(blocks.filter((b) => b.kind === "enum").map((b) => b.name));
  const models = blocks.filter((b) => b.kind === "model");
  const modelNames = new Set(models.map((b) => b.name));
  const tables: Record<string, Record<string, SourceValueKind>> = {};
  for (const model of models) {
    const table = mappedName(model.lines.filter((l) => l.startsWith("@@map(")).join(" "), model.name);
    const columns: Record<string, SourceValueKind> = {};
    for (const line of model.lines) {
      const field = parseFieldLine(line);
      if (field === null) continue;
      const kind = prismaFieldKind(field, enums, modelNames);
      if (kind !== null) columns[mappedName(field.attrs, field.name)] = kind;
    }
    if (!EXCLUDED_TABLES.has(table)) tables[table] = columns;
  }
  return Object.fromEntries(Object.entries(tables).sort(([a], [b]) => (a < b ? -1 : 1)));
}
