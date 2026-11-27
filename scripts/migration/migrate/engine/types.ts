import type { SourceMap } from "../source-map/source-map-types";
import type { MigrationContext } from "../context/types";

export type SourceRow = Record<string, unknown>;

export interface FieldRule {
  // Target column.
  to: string;
  // Source field to read; defaults to the target name.
  from?: string;
  transform?: (value: unknown, row: SourceRow, ctx: MigrationContext) => unknown;
}

export interface FileRule {
  // Target column that receives the StoredFile id.
  to: string;
  // Source fields: the storage key under the uploads root, the file name and the MIME type (optional).
  key: string;
  name: string;
  mime?: string;
  // MIME type when the row has none.
  mimeDefault?: string;
  // A row without its file is skipped when true, otherwise it is written without the file.
  required: boolean;
  // The file is imported only for rows where this is true (default: every row); otherwise the target field is left null.
  when?: (row: SourceRow) => boolean;
  // Optional target columns that receive the SHA-256 and the byte size of the file.
  sha256To?: string;
  sizeTo?: string;
}

export interface ParentRule {
  // Target field holding the parent id (also the source field of the same name).
  field: string;
  // Parent Prisma model whose migrated ids are checked.
  model: string;
  // An optional parent that was not migrated clears the field instead of skipping the row.
  optional: boolean;
}

export interface TableSpec {
  // Prisma model in the Oakportal schema, for example "Company".
  target: string;
  // Oakcloud model name, a key of the source map.
  source: string;
  map: SourceMap;
  // "tenant": only rows of the source tenant; "tenant-or-null": those plus rows with no tenant; "all": every row.
  scope: "tenant" | "tenant-or-null" | "all";
  rules?: FieldRule[];
  // Source fields never copied automatically.
  drop?: string[];
  parents?: ParentRule[];
  // Target fields that point at rows another module copies later (a client service's agreement). They are written empty, then
  // linked once the parent exists (applyLateLinks); a parent that never arrives leaves the field empty instead of skipping the row.
  deferParents?: string[];
  files?: FileRule[];
  // Target field lists that must stay unique within this run; a later row with the same values is reported and skipped.
  unique?: string[][];
  // Target keys that identify an existing row in the workspace (default: id).
  keyFields?: string[];
  // What to do with a row that the key fields already find: "update" (default) or "keep" for global identity rows.
  onExisting?: "update" | "keep";
  skip?: (row: SourceRow, ctx: MigrationContext) => string | null;
  // Runs once on the rows read from the source, before any is written: it may drop rows or add computed fields (such as a
  // file key worked out from a URL). Rows it drops are counted as skipped.
  shapeRows?: (rows: SourceRow[], ctx: MigrationContext) => Promise<SourceRow[]> | SourceRow[];
  // Name of this table in the report when it differs from the target model (a second spec for one model).
  label?: string;
  // What a row does when its unique values repeat an earlier row: skip it (default), merge its children into the
  // earlier row ("merge"), or keep it with the named fields emptied ({ blank }), as R6 requires for ID numbers.
  onDuplicate?: "merge" | { blank: string[] };
}
