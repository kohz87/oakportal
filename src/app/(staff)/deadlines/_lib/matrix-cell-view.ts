import type { MatrixCell } from "@/server/deadlines/group-deadline-matrix";

// The mockup's words for a matrix cell (Filed, Overdue, Pending filing, To be confirmed) and the colour class it takes.
export function matrixCellView(cell: MatrixCell): { label: string; tone: string } {
  if (cell.status === "filed") return { label: "Filed", tone: "filed" };
  if (cell.status === "overdue") return { label: "Overdue", tone: "overdue" };
  if (cell.unconfirmed) return { label: "To be confirmed", tone: "upcoming" };
  return { label: "Pending filing", tone: "due_soon" };
}
