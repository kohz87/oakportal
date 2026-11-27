export interface FieldDef {
  name: string;
  type: string;
  list: boolean;
  /** Everything after the type: attributes such as @map("x") and @db.Date. */
  attrs: string;
}

// One field line of a model block, or null for a block attribute line (@@map, @@index and so on).
export function parseFieldLine(line: string): FieldDef | null {
  if (line.startsWith("@@")) return null;
  const match = /^([A-Za-z0-9_]+)\s+(Unsupported\([^)]*\)|[A-Za-z0-9_]+)(\[\])?(\?)?\s*(.*)$/.exec(line);
  if (!match) throw new Error("Cannot read the schema line: " + line.slice(0, 80));
  return { name: match[1], type: match[2], list: match[3] === "[]", attrs: match[5] };
}
