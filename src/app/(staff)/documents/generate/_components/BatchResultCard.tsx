"use client";

import Link from "next/link";
import { ButtonLink, Card } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { summariseRows } from "../_lib/summarise-rows";
import type { RunRow } from "../_lib/wizard-types";
import { RequestMissingPanel } from "./RequestMissingPanel";
import { WizardBatchProgress } from "./WizardBatchProgress";

export interface BatchResultCardProps {
  rows: RunRow[];
  /** Making them has gone on past the time limit: the page says so and offers a way out. */
  slow: boolean;
  finished: boolean;
  batchId?: string | null;
  onRetry: (row: RunRow) => void;
}

// The drafts of the batch while they are made and after, each with its own status. One that failed can be tried again; the others carry on.
export function BatchResultCard({ rows, slow, finished, batchId = null, onRetry }: BatchResultCardProps) {
  const only = rows.length === 1 && rows[0]!.status === "GENERATED" ? rows[0]! : null;
  return (
    <Card
      title={finished ? "Drafts created" : "Creating the drafts"}
      subtitle={countNoun(rows.length, "draft")}
      actions={
        finished ? (
          <ButtonLink variant="primary" href={only ? generatedDocumentHref(only.documentId) : batchId ? generatedBatchHref(batchId) : "/documents/generated"}>
            {only ? "Open the draft" : "Open generated documents"}
          </ButtonLink>
        ) : null
      }
    >
      {slow ? (
        <div className="li boxed billing-banner" role="status">
          <span className="a">
            <b>This is taking longer than usual</b>
            <span>
              It may still finish — check <Link href="/documents/generated" target="_blank" rel="noopener">Generated documents</Link> (opens in a new tab). Keep this tab open until it finishes. Drafts already made stay in the list.
            </span>
          </span>
        </div>
      ) : null}
      <WizardBatchProgress rows={rows} onRetry={finished ? onRetry : undefined} />
      <p className="mut" role="status">
        {summariseRows(rows)}
      </p>
      <RequestMissingPanel rows={rows} />
    </Card>
  );
}
