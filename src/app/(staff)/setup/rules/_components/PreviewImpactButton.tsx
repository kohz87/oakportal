"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { ImpactRow } from "./ImpactRow";
import type { ImpactRowView } from "../_lib/to-impact-rows";

export interface PreviewImpactButtonProps {
  ruleName: string;
  rows: ImpactRowView[];
  openCount: number;
  closedCount: number;
}

const SHOWN_FIRST = 10;

// "Preview impact" (mockup): a dialog listing the open deadlines that publishing a change would recalculate.
export function PreviewImpactButton({ ruleName, rows, openCount, closedCount }: PreviewImpactButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Preview impact
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Preview impact">
        <h2>Preview impact</h2>
        <p className="mut">If you publish a change to {ruleName}, these open deadlines are recalculated:</p>
        <div className="list">
          {rows.length === 0 ? <p className="mut">No open deadlines use this rule yet.</p> : null}
          {rows.slice(0, SHOWN_FIRST).map((row) => <ImpactRow key={row.id} row={row} />)}
          {rows.length > SHOWN_FIRST ? (
            <details className="board-more">
              <summary>Show all {rows.length}</summary>
              {rows.slice(SHOWN_FIRST).map((row) => <ImpactRow key={row.id} row={row} />)}
            </details>
          ) : null}
        </div>
        <p className="foot-note">
          {openCount + (openCount === 1 ? " deadline" : " deadlines")} · filed ones never change
          {closedCount > 0 ? " (" + closedCount + " closed)" : ""}.
          {openCount > rows.length ? " Showing the first " + rows.length + "." : ""}
        </p>
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
