"use client";

import { useState } from "react";
import { Card, EmptyState, ListRow, MoreMenu } from "@/components/ui";

export interface AuditRow {
  title: string;
  subtitle: string;
  /** A repeated draft edit, shown only after "Show draft changes" in the card's "…". */
  draftChange: boolean;
}

// The audit trail card. Draft edits are hidden until the card's "…" is used; the rest is a plain list, as in the mockup.
export function AuditTrailPanel({ rows }: { rows: AuditRow[] }) {
  const [showDrafts, setShowDrafts] = useState(false);
  const drafts = rows.filter((row) => row.draftChange).length;
  const shown = showDrafts ? rows : rows.filter((row) => !row.draftChange);
  return (
    <Card
      title="Audit trail"
      subtitle="Kept with the completion certificate"
      actions={
        drafts > 0 ? (
          <MoreMenu label="More actions for the audit trail">
            {(close) => (
              <button type="button" onClick={() => { setShowDrafts(!showDrafts); close(); }}>
                {showDrafts ? "Hide draft changes" : "Show draft changes (" + drafts + ")"}
              </button>
            )}
          </MoreMenu>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="No activity yet" />
      ) : (
        <div className="list">
          {shown.map((row, index) => (
            <ListRow key={index} title={row.title} subtitle={row.subtitle} />
          ))}
        </div>
      )}
    </Card>
  );
}
