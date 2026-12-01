import { deadlineNeedsCheck } from "@/lib/deadlines/deadline-needs-check";
import { deadlineTiming, type DeadlineTiming } from "./deadline-timing";
import { matrixCellStatus, type MatrixCellStatus } from "./matrix-cell-status";

export type DeadlineGroupRow = {
  id: string;
  companyId: string;
  companyName: string | null;
  dueDay: string;
  status: string;
  ownerId: string | null;
  ownerName: string | null;
  ruleCode: string | null;
  ruleName: string | null;
  servicePaused: boolean;
  filingStatusUnconfirmed?: boolean;
  periodProvisional?: boolean;
  linkedTask: { id: string; title: string } | null;
};

// One cell: the next open due date for a client and filing type, or the latest filed one when nothing is open.
// openCount is every open deadline of the pair, so a cell with more than one says how many more there are.
export type MatrixCell = {
  status: MatrixCellStatus;
  dueDay: string;
  deadlineId: string;
  openCount: number;
  filedCount: number;
  servicePaused: boolean;
  // Timing of the open deadline shown (null when the cell shows a filed one), for the shared status wording.
  timing: DeadlineTiming | null;
  // Set when the open deadline shown still needs its date checked (see deadlineNeedsCheck).
  needsCheck?: boolean;
  linkedTask: { id: string; title: string } | null;
};

const NO_RULE_KEY = "_none";

// Clients down, filing types (rule name or code) across. Rows must be sorted by due date ascending.
export function groupDeadlineMatrix(rows: DeadlineGroupRow[], todayKey: string) {
  const companies = new Map<string, string>();
  const columns = new Map<string, string>();
  const cells: Record<string, Record<string, MatrixCell>> = {};
  for (const row of rows) {
    if (row.status !== "OPEN" && row.status !== "COMPLETED") continue;
    const key = row.ruleCode ?? NO_RULE_KEY;
    companies.set(row.companyId, row.companyName ?? "Unknown company");
    columns.set(key, row.ruleName ?? row.ruleCode ?? "Other");
    const byRule = (cells[row.companyId] ??= {});
    const cell = byRule[key];
    if (row.status === "OPEN") {
      if (!cell || cell.status === "filed") {
        const counts = { openCount: (cell?.openCount ?? 0) + 1, filedCount: cell?.filedCount ?? 0 };
        byRule[key] = { status: matrixCellStatus(row.dueDay, todayKey), dueDay: row.dueDay, deadlineId: row.id, servicePaused: row.servicePaused, linkedTask: row.linkedTask, timing: deadlineTiming("OPEN", row.dueDay, todayKey), ...counts, ...(deadlineNeedsCheck(row) ? { needsCheck: true } : {}) };
      } else {
        cell.openCount += 1;
      }
    } else if (!cell) {
      byRule[key] = { status: "filed", dueDay: row.dueDay, deadlineId: row.id, openCount: 0, filedCount: 1, servicePaused: row.servicePaused, linkedTask: row.linkedTask, timing: null };
    } else {
      cell.filedCount += 1;
      if (cell.status === "filed") Object.assign(cell, { dueDay: row.dueDay, deadlineId: row.id });
    }
  }
  const sortedCompanies = [...companies].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  const sortedColumns = [...columns].map(([key, name]) => ({ key, name })).sort((a, b) => a.name.localeCompare(b.name));
  return { columns: sortedColumns, companies: sortedCompanies, cells };
}
