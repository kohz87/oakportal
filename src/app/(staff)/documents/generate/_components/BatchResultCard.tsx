"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, ButtonLink, Card } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { countNoun } from "@/lib/labels/count-noun";
import { joinNames } from "@/lib/labels/join-names";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { summariseRows } from "../_lib/summarise-rows";
import type { BatchEnvelopes } from "../_lib/use-batch-envelopes";
import type { RunRow } from "../_lib/wizard-types";
import { EnvelopeLine } from "./EnvelopeLine";
import { RequestMissingPanel } from "./RequestMissingPanel";
import { WizardBatchProgress } from "./WizardBatchProgress";

export interface BatchResultCardProps {
  rows: RunRow[];
  /** Making them has gone on past the time limit: the page says so and offers a way out. */
  slow: boolean;
  finished: boolean;
  batchId?: string | null;
  /** The documents nobody had on the screen as they were made, by documentAtKey. */
  unopened?: readonly string[];
  onRetry: (row: RunRow) => void;
  /** Makes one from its template as it is now; ask when somebody's own words do not fit there, with the sections that can't print beside them, and anew goes on without them. */
  onRenew: (row: RunRow, anew?: boolean) => Promise<{ ask: string[] } | "done">;
  /** Their envelopes in e-signing; null for somebody who may not make any. */
  envelopes: { rows: BatchEnvelopes["rows"]; busy: boolean; make: (companyIds: string[], how?: "again" | "anew" | "take") => void; aiOn: boolean } | null;
}

// The documents of the batch while they are made and after, by company, each with its own status; one that failed can be tried again. Then the one way on: their envelopes in
// e-signing, one for each company. A company whose envelope could not be made says why; the others are not held up.
export function BatchResultCard({ rows, slow, finished, batchId = null, unopened = [], onRetry, onRenew, envelopes }: BatchResultCardProps) {
  const [asking, setAsking] = useState<{ row: RunRow; sections: string[] } | null>(null);
  const only = rows.length === 1 && rows[0]!.status === "GENERATED" ? rows[0]! : null;
  const companies = [...new Map(rows.map(({ companyId, companyName }) => [companyId, companyName]))].map(([id, name]) => ({ id, name, rows: rows.filter((row) => row.companyId === id) }));
  const whole = companies.filter((company) => company.rows.every(({ status }) => status === "GENERATED"));
  const waiting = whole.filter(({ id }) => envelopes?.rows[id]?.status !== "ready");
  const documents = (
    <ButtonLink variant={envelopes ? undefined : "primary"} href={only ? generatedDocumentHref(only.documentId) : batchId ? generatedBatchHref(batchId) : "/documents/generated"}>
      {only ? "Open the draft" : "Open generated documents"}
    </ButtonLink>
  );
  return (
    <Card
      title={finished ? "Documents generated" : "Generating the documents"}
      // Beside the button that does it, and above it on a phone, so it is read before the press.
      subtitle={
        finished && envelopes && waiting.length > 0
          ? countNoun(rows.length, "document") + ". Creating the " + (waiting.length === 1 ? "envelope" : "envelopes") + " finalises the documents; nothing is sent." + (envelopes.aiOn ? " For a document without a signature block, its text and the signers’ names go to your AI connector." : "")
          : countNoun(rows.length, "document")
      }
      actions={
        finished ? (
          <span className="acts">
            {documents}
            {envelopes && whole.length > 0 ? (
              waiting.length === 0 ? (
                <ButtonLink variant="primary" href="/documents/esigning">
                  Open e-signing
                </ButtonLink>
              ) : (
                <Button variant="primary" disabled={envelopes.busy} onClick={() => envelopes.make(waiting.map(({ id }) => id))}>
                  {envelopes.busy ? "Creating…" : companies.length === 1 ? "Create envelope in e-signing" : "Create " + countNoun(waiting.length, "envelope") + " in e-signing"}
                </Button>
              )
            ) : null}
          </span>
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
      {companies.map(({ id, name, rows: own }) => (
        <section key={id} className="made-company" aria-label={name}>
          <h3 className="people-heading">{name}</h3>
          <WizardBatchProgress rows={own} unopened={unopened} onRetry={finished && !envelopes?.busy ? onRetry : undefined} onRenew={(row) => void onRenew(row).then((answer) => answer !== "done" && setAsking({ row, sections: answer.ask }))} />
          {finished && envelopes ? (
            <EnvelopeLine
              name={name}
              companyId={id}
              row={envelopes.rows[id] ?? null}
              // The records may have changed so that a document can only be made from the start.
              unmade={!whole.some((company) => company.id === id)}
              busy={envelopes.busy}
              onMake={(how) => envelopes.make([id], how)}
            />
          ) : null}
        </section>
      ))}
      <p className="mut" role="status">
        {summariseRows(rows)}
      </p>
      <RequestMissingPanel rows={rows} />
      <ConfirmDialog
        open={asking !== null}
        title="Go on without what you wrote?"
        confirmLabel="Use the template as it is now"
        danger
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          if (asking) void onRenew(asking.row, true);
          setAsking(null);
        }}
      >
        <p>
          {asking && asking.sections.length > 0
            ? "You wrote in " + joinNames(asking.sections.map((name) => "“" + name + "”")) + " of " + asking.row.title + ", beside a place that can't be printed. The template has other words there now, so everything you wrote or formatted yourself in this document would be lost."
            : "What you wrote or formatted yourself in " + (asking?.row.title ?? "") + " doesn't fit the text its template has now, so it would be lost."}{" "}
          Your answers and the people you picked stay.
        </p>
      </ConfirmDialog>
    </Card>
  );
}
