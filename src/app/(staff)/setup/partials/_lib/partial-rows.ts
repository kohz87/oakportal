// The list rows for the partials screen: the server rows with the display label and the usage count.
export type PartialListRow = {
  id: string;
  name: string;
  label: string;
  category: string;
  updatedAt: Date;
  usedIn: number;
};

type ServerRow = {
  id: string;
  name: string;
  displayName: string | null;
  category: string;
  updatedAt: Date;
};

export function partialRows(rows: readonly ServerRow[], usage: ReadonlyMap<string, number>): PartialListRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    label: row.displayName ?? row.name,
    category: row.category,
    updatedAt: row.updatedAt,
    usedIn: usage.get(row.name) ?? 0,
  }));
}
