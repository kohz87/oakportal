type NamedRow = { id: string; source: string; contactId: string | null; idNumberHash: string | null; role: string; address: string | null };

// Rows grouped only because their names match (no contact, no ID number) are parted when they cannot be one person: their addresses
// differ, or they hold the same post twice. Rows joined by a contact or an ID number stay together. No row is lost.
export function splitNamesakes<T extends NamedRow>(rows: readonly T[]): T[][] {
  if (rows.some((row) => row.contactId || row.idNumberHash)) return [[...rows]];
  const clean = (text: string | null) => (text ?? "").replace(/[\s,.]+/g, " ").trim().toLowerCase();
  const clash = (a: T, b: T) => {
    const [left, right] = [clean(a.address), clean(b.address)];
    return (left !== "" && right !== "" && left !== right) || (a.source === "officers" && b.source === "officers" && a.role === b.role);
  };
  const people: T[][] = [];
  for (const row of rows) {
    const same = people.find((person) => person.every((other) => !clash(row, other)));
    if (same) same.push(row);
    else people.push([row]);
  }
  return people;
}
