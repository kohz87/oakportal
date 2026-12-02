"use client";

import Link from "next/link";
import { Button, ButtonLink, Card, Pill } from "@/components/ui";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { fieldLabel } from "../_lib/field-label";
import { summariseRows } from "../_lib/summarise-rows";
import type { RunRow } from "../_lib/wizard-types";
import { RequestMissingPanel } from "./RequestMissingPanel";
import { WizardBatchProgress } from "./WizardBatchProgress";

export interface WizardReviewStepProps {
  rows: RunRow[];
  /** The shared values still empty (keys); they are named so the person knows what to fill in. */
  missing: string[];
  /** Answers about people that still need fixing (Word documents cannot be made without them): Generate waits until there are none. */
  personProblems: string[];
  /** The questions about people are still loading: Generate waits. */
  checkingPeople: boolean;
  running: boolean;
  /** Generating has gone on past the time limit: the page says so and offers a way out. */
  slow?: boolean;
  finished: boolean;
  /** The batch just generated; "Open generated documents" shows only its documents. */
  batchId: string | null;
  error: string | null;
  onGenerate: () => void;
}

// Step 4: the drafts and their status. Generate starts the batch; each draft is rendered in turn.
export function WizardReviewStep({ rows, missing, personProblems, checkingPeople, running, slow = false, finished, batchId, error, onGenerate }: WizardReviewStepProps) {
  const started = rows.some((row) => row.status !== "NOT_STARTED");
  return (
    <Card
      title="Review and generate"
      subtitle={rows.length + (rows.length === 1 ? " draft" : " drafts")}
      actions={missing.length > 0 ? <Pill tone="amber">{missing.length} missing</Pill> : undefined}
    >
      {/* The button comes first so it stays put when the warnings below it appear or go away. */}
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
      {missing.length > 0 ? (
        <p className="mut">
          Still empty: {missing.map(fieldLabel).join(", ")}. The drafts show highlighted placeholders until these are filled in. Go back to Configure to add them.
        </p>
      ) : null}
      {personProblems.length > 0 && !finished ? (
        <div role="alert" className="form-error full">
          <p>These answers need fixing before the documents can be made. Go back to Configure.</p>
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
              It may still finish — check <Link href="/documents/generated" target="_blank" rel="noopener">Generated documents</Link> (opens in a new tab). Keep this tab open until it finishes. You can also use Back to return to Configure; drafts already made stay in the list.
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

