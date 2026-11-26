// The list rows for the templates screen: the server rows with the field count added.
export type TemplateListRow = {
  id: string;
  name: string;
  category: string;
  isActive: boolean;
  version: number;
  updatedAt: Date;
  fieldCount: number;
};

type ServerRow = {
  id: string;
  name: string;
  category: string;
  isActive: boolean;
  version: number;
  updatedAt: Date;
  placeholders: unknown;
};

export function templateRows(rows: readonly ServerRow[]): TemplateListRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    isActive: row.isActive,
    version: row.version,
    updatedAt: row.updatedAt,
    fieldCount: Array.isArray(row.placeholders) ? row.placeholders.filter((ref) => (ref as { type?: unknown }).type === "field").length : 0,
  }));
}
