"use client";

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
  running: boolean;
  finished: boolean;
  /** The batch just generated; "Open generated documents" shows only its documents. */
  batchId: string | null;
  error: string | null;
  onGenerate: () => void;
}

// Step 4: the drafts and their status. Generate starts the batch; each draft is rendered in turn.
export function WizardReviewStep({ rows, missing, running, finished, batchId, error, onGenerate }: WizardReviewStepProps) {
  const started = rows.some((row) => row.status !== "NOT_STARTED");
  return (
    <Card
      title="Review and generate"
      subtitle={rows.length + (rows.length === 1 ? " draft" : " drafts")}
      actions={missing.length > 0 ? <Pill tone="amber">{missing.length} missing</Pill> : undefined}
    >
      {missing.length > 0 ? (
        <p className="mut">
          Still empty: {missing.map(fieldLabel).join(", ")}. The drafts show highlighted placeholders until these are filled in. Go back to Configure to add them.
        </p>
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
          <Button variant="primary" onClick={onGenerate} disabled={running || rows.length === 0}>
            {running ? "Generating…" : "Generate " + rows.length + (rows.length === 1 ? " draft" : " drafts")}
          </Button>
        )}
      </div>
    </Card>
  );
}

