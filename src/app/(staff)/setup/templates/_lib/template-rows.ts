// The list rows for the templates screen: the server rows with the field count added.
export type TemplateListRow = {
  id: string;
  name: string;
  category: string;
  isActive: boolean;
  version: number;
  updatedAt: Date;
  fieldCount: number;
  documents: number;
  /** An Oakcloud Word template. */
  wordTemplate: boolean;
  /** A Word template whose Word file has not been imported: it cannot be used to generate documents yet. */
  wordFileMissing: boolean;
  /** What a Word template needs that Oakportal cannot fill yet; empty when it is ready. */
  wordNeeds: string[];
  /** "missing" or "mismatch" when the Word file cannot be used; null otherwise. */
  wordFileState: string | null;
};

type ServerRow = {
  id: string;
  name: string;
  category: string;
  isActive: boolean;
  version: number;
  updatedAt: Date;
  placeholders: unknown;
  wordTemplate?: boolean;
  wordFileMissing?: boolean;
  wordNeeds?: string[];
  wordFileState?: string | null;
};

export function templateRows(rows: readonly ServerRow[], documents: ReadonlyMap<string, number> = new Map()): TemplateListRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    isActive: row.isActive,
    version: row.version,
    updatedAt: row.updatedAt,
    documents: documents.get(row.id) ?? 0,
    wordTemplate: row.wordTemplate ?? false,
    wordFileMissing: row.wordFileMissing ?? false,
    wordNeeds: row.wordNeeds ?? [],
    wordFileState: row.wordFileState ?? null,
    fieldCount: Array.isArray(row.placeholders) ? row.placeholders.filter((ref) => (ref as { type?: unknown }).type === "field").length : 0,
  }));
}
