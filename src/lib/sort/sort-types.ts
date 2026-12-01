export type SortDir = "asc" | "desc";

// A list's order: the column key (or field name) it is sorted on and the direction.
export interface SortState {
  key: string;
  dir: SortDir;
}
