import type { ReactNode } from "react";

// A table cell of a table without set column widths: plain text is cut at three lines with an ellipsis, anything else (a link, a
// name with a badge) wraps inside a limited width. So one very long name never pushes the other columns and the row's buttons
// off the card. The cell's hover title (set by DataTable) holds the full text.
export function wrapCell(content: ReactNode): ReactNode {
  if (typeof content === "string") return <span className="cell-clip">{content}</span>;
  if (typeof content === "number" || content === null || content === undefined || typeof content === "boolean") return content;
  return <div className="cell-wrap">{content}</div>;
}
