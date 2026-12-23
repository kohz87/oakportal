import { Button, ClipName, ClipText, Pill } from "@/components/ui";
import { itemStatusView } from "../_lib/item-status-view";
import type { RunRow } from "../_lib/wizard-types";

export interface WizardBatchProgressProps {
  rows: RunRow[];
  /** Tries one that failed again. */
  onRetry?: (row: RunRow) => void;
}

// One line per draft, with its own status. Failed drafts keep their message; the rest of the batch carries on.
export function WizardBatchProgress({ rows, onRetry }: WizardBatchProgressProps) {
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
              <span>
                {row.message || (
                  <>
                    <ClipName name={row.companyName} /> · {row.templateName}
                  </>
                )}
              </span>
            </span>
            {row.status === "FAILED" && onRetry ? (
              <Button size="sm" onClick={() => onRetry(row)} aria-label={"Read again and make " + row.title}>
                Read again and make it
              </Button>
            ) : null}
            <Pill tone={view.tone}>{view.label}</Pill>
          </div>
        );
      })}
    </div>
  );
}
