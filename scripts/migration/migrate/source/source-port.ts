// The one interface the migrator reads Oakcloud through. Two implementations exist: the live Oakcloud database (pg-source-port.ts)
// and an .oakbackup file (backup/backup-source-port.ts). Nothing else reads the source.
export interface TableRead {
  /** Oakcloud table name. */
  table: string;
  /** Columns to return, keyed by their Oakcloud column names. */
  columns: string[];
  /** Tenant filter as readSourceRows applies it: the tenant's rows, plus rows with no tenant when orNull is true. */
  tenant?: { column: string; tenantId: string; orNull: boolean };
  /** Rows whose column equals the value exactly. */
  equals?: Record<string, string | number | boolean>;
  /** Columns that must not be null. */
  notNull?: string[];
  /** Columns that must be null. */
  isNull?: string[];
  /** Ascending sort keys; null values sort last. */
  orderBy?: string[];
}

export interface SourcePort {
  readonly kind: "pg" | "backup";
  /** Plain-text report warnings gathered while reading (a backup from an older Oakcloud lacks some tables and columns). Each text once. */
  readonly notices?: ReadonlySet<string>;
  /** Rows of one table, each keyed by Oakcloud column name, with Postgres-equivalent JavaScript values. */
  readTable(read: TableRead): Promise<Record<string, unknown>[]>;
  /** The plain text of a connector secret. Throws when the value is locked or no key is available. */
  openSecret(stored: string): string;
  close(): Promise<void>;
}

export interface SourceFilesPort {
  /** The bytes of one stored file, or null when it is missing, unsafe or larger than maxBytes. */
  readFile(key: string, maxBytes: number): Promise<Uint8Array | null>;
  /** What the source says about a file without reading it: its size and SHA-256 (a backup lists both and checks the bytes against them when read). Null when the source has no such file. Absent on sources that cannot say. */
  inspectFile?(key: string): { size: number; sha256: string } | null;
}
