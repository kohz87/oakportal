import type { MdInline } from "@/lib/markdown/markdown-types";
import { MarkdownInline } from "./MarkdownInline";

export interface MarkdownStackedRowsProps {
  head: readonly (readonly MdInline[])[];
  rows: readonly (readonly (readonly MdInline[])[])[];
}

// A wide table drawn as one small block per row, "Header: value" on each line, header in bold. The answer window is about
// 330px wide, so a table with many columns cannot sit side by side without scrolling sideways (and a table that scrolls
// inside the conversation hides its right columns); stacked, every value stays readable at any width.
export function MarkdownStackedRows({ head, rows }: MarkdownStackedRowsProps) {
  return (
    <div className="md-stack">
      {rows.map((row, r) => (
        <div key={r} className="md-rec">
          {row.map((cell, col) => (
            <div key={col}>
              <strong>
                <MarkdownInline nodes={head[col]} />
              </strong>
              : <MarkdownInline nodes={cell} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
