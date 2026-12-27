import { Button, ButtonLink, ClipText, Pill } from "@/components/ui";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { documentAtKey } from "../_lib/document-at-key";
import { itemStatusView } from "../_lib/item-status-view";
import type { RunRow } from "../_lib/wizard-types";

export interface WizardBatchProgressProps {
  rows: RunRow[];
  /** The ones nobody had on the screen as they were made, by documentAtKey. */
  unopened?: readonly string[];
  /** Tries one that failed again. */
  onRetry?: (row: RunRow) => void;
  /** Makes one that can't be made from the text its batch was started with from its template as it is now. */
  onRenew?: (row: RunRow) => void;
}

// One line per document of a company, with its own status, and the way to its draft when something in it is blank. Failed drafts keep their message; the rest of the batch carries on.
export function WizardBatchProgress({ rows, unopened = [], onRetry, onRenew }: WizardBatchProgressProps) {
  return (
    <div className="list">
      {rows.map((row) => {
        const view = itemStatusView(row.status);
        return (
          <div key={row.itemId} className="li">
            <span className="a">
              <b>
                <ClipText text={row.title} />
              </b>
              <span>{[row.message || row.templateName, row.status === "GENERATED" && unopened.includes(documentAtKey(row)) ? "Not opened yet." : ""].filter(Boolean).join(" · ")}</span>
            </span>
            {row.status === "FAILED" && onRetry && row.templateNow !== undefined ? (
              <Button size="sm" onClick={() => onRenew?.(row)} aria-label={"Use the template as it is now for " + row.title}>
                Use the template as it is now
              </Button>
            ) : row.status === "FAILED" && onRetry ? (
              <Button size="sm" onClick={() => onRetry(row)} aria-label={"Read again and make " + row.title}>
                Read again and make it
              </Button>
            ) : null}
            {row.status === "GENERATED" && row.missing.length > 0 ? (
              <ButtonLink size="sm" href={draftWorkflowHref(row.documentId)} target="_blank" rel="noreferrer" aria-label={"Fill in " + row.title + " (opens in a new tab)"}>
                Fill in
              </ButtonLink>
            ) : null}
            <Pill tone={view.tone}>{view.label}</Pill>
          </div>
        );
      })}
    </div>
  );
}
