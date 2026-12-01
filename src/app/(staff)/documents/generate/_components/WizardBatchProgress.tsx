import { ClipName, ClipText, Pill } from "@/components/ui";
import { itemStatusView } from "../_lib/item-status-view";
import type { RunRow } from "../_lib/wizard-types";

// One line per draft, with its own status. Failed drafts keep their message; the rest of the batch carries on.
export function WizardBatchProgress({ rows }: { rows: RunRow[] }) {
  return (
    <div className="list">
      {rows.map((row, index) => {
        const view = itemStatusView(row.status);
        return (
          <div key={index} className="li">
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
            <Pill tone={view.tone}>{view.label}</Pill>
          </div>
        );
      })}
    </div>
  );
}

