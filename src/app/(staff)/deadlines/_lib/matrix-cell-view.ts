import type { MatrixCell } from "@/server/deadlines/group-deadline-matrix";
import { deadlineStatusView, type DeadlineStatusKind } from "./deadline-status-view";

const TONE_BY_KIND: Record<DeadlineStatusKind, string> = {
  filed: "filed",
  waived: "filed",
  cancelled: "filed",
  overdue: "overdue",
  to_confirm: "upcoming",
  due_today: "due_soon",
  pending: "due_soon",
};

// The words (from the shared deadline status) and the colour class for a matrix cell, plus a note of how many more open deadlines
// the client has for the same filing type. The count is of the deadlines the matrix loaded, so when a tile, check or owner
// filter narrows them the note says "match" instead of claiming to be every open deadline.
export function matrixCellView(cell: MatrixCell, narrowed = false): { label: string; tone: string; more: string | null } {
  const view = deadlineStatusView(cell.status === "filed" ? "COMPLETED" : "OPEN", cell.timing, cell.needsCheck === true);
  const more = Math.max(0, cell.openCount - (cell.status === "filed" ? 0 : 1));
  return { label: view.label, tone: TONE_BY_KIND[view.kind], more: more > 0 ? "+" + more + (narrowed ? " more match" : " more open") : null };
}
