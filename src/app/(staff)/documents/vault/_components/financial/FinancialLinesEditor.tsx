"use client";

import { Button } from "@/components/ui/Button";
import { ResizableTableBox } from "@/components/ui/ResizableTableBox";
import type { DraftLine } from "./financial-draft";
import { FinancialLineRow } from "./FinancialLineRow";

export interface FinancialLinesEditorProps {
  lines: DraftLine[];
  // Keys of the lines whose amount does not match quantity times unit price.
  mismatchKeys: string[];
  onLineChange: (key: string, patch: Partial<Omit<DraftLine, "key">>) => void;
  onLineRemove: (key: string) => void;
  onLineAdd: () => void;
}

// The line items table with add and remove. The totals are worked out by the summary beside it.
export function FinancialLinesEditor({ lines, mismatchKeys, onLineChange, onLineRemove, onLineAdd }: FinancialLinesEditorProps) {
  return (
    <div className="vault-panel">
      <ResizableTableBox>
        <table className="t">
          <thead>
            <tr>
              <th data-col="no">No.</th>
              <th data-col="description">Description</th>
              <th data-col="quantity">Quantity</th>
              <th data-col="unitPrice">Unit price</th>
              <th data-col="amount">Amount</th>
              <th>
                <span className="sr-only">Check</span>
              </th>
              <th>
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <FinancialLineRow
                key={line.key}
                line={line}
                position={index + 1}
                mismatch={mismatchKeys.includes(line.key)}
                onChange={(patch) => onLineChange(line.key, patch)}
                onRemove={() => onLineRemove(line.key)}
              />
            ))}
          </tbody>
        </table>
      </ResizableTableBox>
      <Button size="sm" icon="plus" onClick={onLineAdd}>
        Add line
      </Button>
    </div>
  );
}
