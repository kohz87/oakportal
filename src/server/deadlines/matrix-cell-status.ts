export type MatrixCellStatus = "overdue" | "due_soon" | "upcoming" | "filed";

// An open deadline due within this many days (and not overdue) counts as due soon.
export const DUE_SOON_DAYS = 30;

// The status a matrix cell shows for its open deadline. Filed cells are decided by the caller (nothing is open).
export function matrixCellStatus(dueDay: string, todayKey: string): Exclude<MatrixCellStatus, "filed"> {
  if (dueDay < todayKey) return "overdue";
  const days = (Date.parse(dueDay + "T00:00:00Z") - Date.parse(todayKey + "T00:00:00Z")) / 86_400_000;
  return days <= DUE_SOON_DAYS ? "due_soon" : "upcoming";
}
