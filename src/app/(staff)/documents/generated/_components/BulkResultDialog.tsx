"use client";

import Link from "next/link";
import { Button, Dialog } from "@/components/ui";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";

export interface BulkResultDialogProps {
  open: boolean;
  summary: string;
  outcomes: readonly BulkOutcome[];
  onClose: () => void;
  /** Documents not done that are not listed in outcomes. */
  more?: number;
}

// What was not done to each document, with why: the skipped and refused rows only (the done ones are in the summary). Refused rows link the
// envelope or task that stops them.
export function BulkResultDialog({ open, summary, outcomes, onClose, more = 0 }: BulkResultDialogProps) {
  const notDone = outcomes.filter((row) => row.outcome !== "done");
  return (
    <Dialog open={open} onClose={onClose} label="What happened to the documents">
      <h2>{summary}</h2>
      {notDone.length > 0 ? (
        <ul className="bulk-list stacked">
          {notDone.map((row) => (
            <li key={row.id}>
              <b>{row.title}</b>
              {row.reason ? <span className="foot-note">{row.reason}</span> : null}
              {row.link ? <Link href={row.link.href}>{row.link.label}</Link> : null}
            </li>
          ))}
          {more > 0 ? <li className="foot-note">and {more} more, listed in Not included.txt in the zip</li> : null}
        </ul>
      ) : null}
      <div className="acts end">
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
