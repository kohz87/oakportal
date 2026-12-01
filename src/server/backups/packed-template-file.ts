// One Word template file carried in a backup, under the storage key its template record names.
export interface PackedTemplateFile {
  key: string;
  sizeBytes: number;
  sha256: string;
  entry: string;
  bytes: Uint8Array;
}

// A template file a record points at that could not go into the backup: not on disk, or its bytes differ from the record.
export interface LeftOutTemplateFile {
  key: string;
  reason: "missing" | "changed";
}

export interface CollectedTemplateFiles {
  packed: PackedTemplateFile[];
  leftOut: LeftOutTemplateFile[];
}
