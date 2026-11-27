"use client";

import { useState } from "react";
import { Button, Dialog, ListRow, Pill } from "@/components/ui";
import type { ImpactRowView } from "../_lib/to-impact-rows";

export interface PreviewImpactButtonProps {
  ruleName: string;
  rows: ImpactRowView[];
  openCount: number;
  closedCount: number;
}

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
          {rows.map((row) => (
            <ListRow
              key={row.id}
              title={row.companyName}
              subtitle={row.period + " · due " + row.due}
              right={<Pill tone={row.unconfirmed ? "blue" : "amber"}>{row.unconfirmed ? "To be confirmed" : "Pending filing"}</Pill>}
            />
          ))}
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
