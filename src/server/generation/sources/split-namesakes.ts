type NamedRow = { id: string; source: string; contactId: string | null; idNumberHash: string | null; role: string; address: string | null };

// Rows grouped only because their names match (no contact, no ID number) are parted when they cannot be one person: their addresses
// differ, they hold the same post twice, or they are two shareholders (one person's two share classes at one
// address stay one). role is the post, or the share class. Rows joined by a contact or an ID number stay together. No row is lost.
export function splitNamesakes<T extends NamedRow>(rows: readonly T[]): T[][] {
  if (rows.some((row) => row.contactId || row.idNumberHash)) return [[...rows]];
  const clean = (text: string | null) => (text ?? "").replace(/[\s,.]+/g, " ").trim().toLowerCase();
  const clash = (a: T, b: T) => {
    const [left, right] = [clean(a.address), clean(b.address)];
    if (left !== "" && right !== "" && left !== right) return true;
    if (a.source !== b.source) return false;
    return a.role === b.role || (a.source === "shareholders" && (left === "" || right === ""));
  };
  const people: T[][] = [];
  for (const row of rows) {
    const same = people.find((person) => person.every((other) => !clash(row, other)));
    if (same) same.push(row);
    else people.push([row]);
  }
  return people;
}
