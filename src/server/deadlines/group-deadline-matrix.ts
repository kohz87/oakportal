export type DeadlineGroupRow = {
  id: string;
  companyId: string;
  companyName: string | null;
  dueDay: string;
  status: string;
  ownerId: string | null;
  ownerName: string | null;
};

export type MatrixCell = { total: number; open: number; completed: number };

// Companies down, months across. Cells count occurrences due in that month.
export function groupDeadlineMatrix(rows: DeadlineGroupRow[]) {
  const months = [...new Set(rows.map((r) => r.dueDay.slice(0, 7)))].sort();
  const companies = new Map<string, string>();
  const cells: Record<string, Record<string, MatrixCell>> = {};
  for (const row of rows) {
    companies.set(row.companyId, row.companyName ?? "Unknown company");
    const month = row.dueDay.slice(0, 7);
    const byMonth = (cells[row.companyId] ??= {});
    const cell = (byMonth[month] ??= { total: 0, open: 0, completed: 0 });
    cell.total += 1;
    if (row.status === "OPEN") cell.open += 1;
    if (row.status === "COMPLETED") cell.completed += 1;
  }
  const sortedCompanies = [...companies].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  return { months, companies: sortedCompanies, cells };
}
