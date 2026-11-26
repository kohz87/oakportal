import { monthBounds } from "./month-bounds";

export type GridCell = { day: string } | null;

// Weeks start on Monday. Null cells pad the first and last week; one cell per day of the month.
export function monthGrid(monthKey: string): GridCell[] {
  const [year, month] = [Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7))];
  const days = Number(monthBounds(monthKey).to.slice(8, 10));
  const leading = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: GridCell[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push({ day: monthKey + "-" + String(day).padStart(2, "0") });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
