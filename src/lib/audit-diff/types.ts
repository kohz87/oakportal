// One changed path between two audit snapshots. Values are already formatted strings; secret values are never included.
export type DiffKind = "added" | "removed" | "changed";

export interface DiffRow {
  path: string;
  kind: DiffKind;
  before: string | null;
  after: string | null;
  secret: boolean;
}

// A leaf of a flattened JSON value. For a secret key the value is kept only for comparison, never for display.
export interface FlatLeaf {
  value: unknown;
  secret: boolean;
}
