import { useContext } from "react";
import type { MdAlign, MdInline } from "@/lib/markdown/markdown-types";
import { isNumericMarkdownCell } from "@/lib/markdown/is-numeric-markdown-cell";
import { markdownTableFits } from "@/lib/markdown/markdown-table-fits";
import { AskScoreBudgetContext } from "./AskScoreBudgetContext";
import { MarkdownInline } from "./MarkdownInline";
import { MarkdownStackedRows } from "./MarkdownStackedRows";

export interface MarkdownTableProps {
  align: readonly MdAlign[];
  head: readonly (readonly MdInline[])[];
  rows: readonly (readonly (readonly MdInline[])[])[];
}

// A GFM table of up to five columns (ten in the maximised window) that fits the window (markdownTableFits); wider or longer-worded tables become stacked
// rows, because side by side they would break words or push the whole conversation sideways. Its own class (not table.t, which turns into cards on a phone): the answer sits in a narrow window, so the
// table is full width and its cells wrap instead of scrolling.
export function MarkdownTable({ align, head, rows }: MarkdownTableProps) {
  const budget = useContext(AskScoreBudgetContext);
  if (!markdownTableFits(head, rows, budget)) return <MarkdownStackedRows head={head} rows={rows} />;
  const cls = (col: number) => (align[col] ? "md-" + align[col] : undefined);
  return (
    <table className="md-table">
      <thead>
        <tr>
          {head.map((cell, col) => (
            <th key={col} className={cls(col)}>
              <MarkdownInline nodes={cell} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((cell, col) => (
              <td key={col} className={[cls(col), isNumericMarkdownCell(cell) ? "md-num" : undefined].filter(Boolean).join(" ") || undefined}>
                <MarkdownInline nodes={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
