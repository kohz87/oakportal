// The list rows for the sections screen: the server rows with the display label, the usage count and whether each is still a Word file.
export type PartialListRow = {
  id: string;
  name: string;
  label: string;
  category: string;
  updatedAt: Date;
  usedIn: number;
  isWord: boolean;
};

type ServerRow = {
  id: string;
  name: string;
  displayName: string | null;
  category: string;
  updatedAt: Date;
};

export function partialRows(rows: readonly ServerRow[], usage: ReadonlyMap<string, number>, word: ReadonlySet<string>): PartialListRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    label: row.displayName ?? row.name,
    category: row.category,
    updatedAt: row.updatedAt,
    usedIn: usage.get(row.name) ?? 0,
    isWord: word.has(row.id),
  }));
}
