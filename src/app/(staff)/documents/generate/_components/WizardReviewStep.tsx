"use client";

import Link from "next/link";
import { Card, Pill } from "@/components/ui";
import { summariseRows } from "../_lib/summarise-rows";
import type { RunRow } from "../_lib/wizard-types";
import { RequestMissingPanel } from "./RequestMissingPanel";
import { WizardBatchProgress } from "./WizardBatchProgress";

export interface WizardReviewStepProps {
  rows: RunRow[];
  /** The labels of the shared values still empty, so the person knows what to fill in. */
  missing: string[];
  /** What still needs fixing (too many companies, a wrong value, an answer about a person): Generate waits until there is nothing. */
  personProblems: string[];
  running: boolean;
  /** Generating has gone on past the time limit: the page says so and offers a way out. */
  slow?: boolean;
  finished: boolean;
  error: string | null;
}

// Step 4: the drafts and their status. Generate, on the floating bar, starts the batch; each draft is rendered in turn.
export function WizardReviewStep({ rows, missing, personProblems, running, slow = false, finished, error }: WizardReviewStepProps) {
  const started = rows.some((row) => row.status !== "NOT_STARTED");
  return (
    <Card
      title="Review and generate"
      subtitle={rows.length + (rows.length === 1 ? " draft" : " drafts")}
      actions={missing.length > 0 ? <Pill tone="amber">{missing.length} missing</Pill> : undefined}
    >
      {missing.length > 0 ? (
        <p className="mut">
          Still empty: {missing.join(", ")}. {finished ? "They are marked in the documents; open one to fill them in." : "They are marked in the documents until they are filled in. Go back to Configure to see each one."}
        </p>
      ) : null}
      {personProblems.length > 0 && !finished ? (
        <div role="alert" className="form-error full">
          <p>These need fixing before the documents can be made. Go back to fix them.</p>
          <ul>
            {personProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {running && slow ? (
        <div className="li boxed billing-banner" role="status">
          <span className="a">
            <b>This is taking longer than usual</b>
            <span>
              It may still finish — check <Link href="/documents/generated" target="_blank" rel="noopener">Generated documents</Link> (opens in a new tab). Keep this tab open until it finishes. You can also use Back at the bottom of the page to return to Configure; drafts already made stay in the list.
            </span>
          </span>
        </div>
      ) : null}
      <WizardBatchProgress rows={rows} />
      {started ? <p className="mut">{summariseRows(rows)}</p> : null}
      <RequestMissingPanel rows={rows} />
      {error ? (
        <p role="alert" className="form-error full">
          {error}
        </p>
      ) : null}
    </Card>
  );
}

