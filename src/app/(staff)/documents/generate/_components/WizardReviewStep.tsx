"use client";

import { Button, ButtonLink, Card, Pill } from "@/components/ui";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { summariseRows } from "../_lib/summarise-rows";
import type { RunRow } from "../_lib/wizard-types";
import { RequestMissingPanel } from "./RequestMissingPanel";
import { WizardBatchProgress } from "./WizardBatchProgress";

export interface WizardReviewStepProps {
  rows: RunRow[];
  missingCount: number;
  /** Answers about people that still need fixing (Word documents cannot be made without them): Generate waits until there are none. */
  personProblems: string[];
  /** The questions about people are still loading: Generate waits. */
  checkingPeople: boolean;
  running: boolean;
  finished: boolean;
  /** The batch just generated; "Open generated documents" shows only its documents. */
  batchId: string | null;
  error: string | null;
  onGenerate: () => void;
}

// Step 4: the drafts and their status. Generate starts the batch; each draft is rendered in turn.
export function WizardReviewStep({ rows, missingCount, personProblems, checkingPeople, running, finished, batchId, error, onGenerate }: WizardReviewStepProps) {
  const started = rows.some((row) => row.status !== "NOT_STARTED");
  return (
    <Card
      title="Review and generate"
      subtitle={rows.length + (rows.length === 1 ? " draft" : " drafts")}
      actions={missingCount > 0 ? <Pill tone="amber">{missingCount} missing</Pill> : undefined}
    >
      {missingCount > 0 ? (
        <p className="mut">The drafts show highlighted placeholders until the missing values arrive.</p>
      ) : null}
      {personProblems.length > 0 && !finished ? (
        <div role="alert" className="form-error full">
          <p>These answers about people need fixing before the documents can be made. Go back to Configure.</p>
          <ul>
            {personProblems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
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
      <div className="acts">
        {finished ? (
          <ButtonLink href={batchId ? generatedBatchHref(batchId) : "/documents/generated"} variant="primary">
            Open generated documents
          </ButtonLink>
        ) : (
          <Button variant="primary" onClick={onGenerate} disabled={running || rows.length === 0 || personProblems.length > 0 || checkingPeople}>
            {running ? "Generating…" : "Generate " + rows.length + (rows.length === 1 ? " draft" : " drafts")}
          </Button>
        )}
      </div>
    </Card>
  );
}

