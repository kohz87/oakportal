"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import type { FinancialActionResult, FinancialReviewStatus, FinancialView, UpdateFinancialInput } from "@/server/vault/financial/financial-types";
import { addDraftLine } from "./add-draft-line";
import { computeLiveTotals } from "./compute-live-totals";
import { draftFromView } from "./draft-from-view";
import { draftToPayload } from "./draft-to-payload";
import type { FinancialDraft } from "./financial-draft";
import { FinancialHeaderFields } from "./FinancialHeaderFields";
import { FinancialLinesEditor } from "./FinancialLinesEditor";
import { FinancialStatusPill } from "./FinancialStatusPill";
import { FinancialTotalsSummary } from "./FinancialTotalsSummary";
import { mismatchKeys } from "./mismatch-keys";
import { removeDraftLine } from "./remove-draft-line";
import { updateDraftLine } from "./update-draft-line";

export interface FinancialReviewFormProps {
  documentId: string;
  initial: FinancialView | null;
  saveAction: (input: UpdateFinancialInput) => Promise<FinancialActionResult>;
  approveAction: (input: { documentId: string; acknowledgeFlags: boolean }) => Promise<FinancialActionResult>;
}

// The review screen for one document's financial reading: header, line items, live totals, save and approve.
export function FinancialReviewForm({ documentId, initial, saveAction, approveAction }: FinancialReviewFormProps) {
  const [draft, setDraft] = useState<FinancialDraft>(() => draftFromView(initial));
  const [status, setStatus] = useState<FinancialReviewStatus | null>(initial?.reviewStatus ?? null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const totals = computeLiveTotals(draft);
  const approved = status === "APPROVED";

  const save = () =>
    startTransition(async () => {
      const result = await saveAction(draftToPayload(documentId, draft));
      setMessage(result.message);
      if (result.ok) setStatus("IN_REVIEW");
    });

  const approve = () =>
    startTransition(async () => {
      const result = await approveAction({ documentId, acknowledgeFlags: acknowledged });
      setMessage(result.message);
      if (result.ok) setStatus("APPROVED");
    });

  return (
    <section className="vault-form">
      <div className="money-row">
        {status === null ? <span>Not read yet. Enter the details and save.</span> : <FinancialStatusPill status={status} />}
      </div>
      <FinancialHeaderFields draft={draft} onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))} />
      <FinancialLinesEditor
        lines={draft.lines}
        mismatchKeys={mismatchKeys(totals)}
        onLineChange={(key, patch) => setDraft((current) => updateDraftLine(current, key, patch))}
        onLineRemove={(key) => setDraft((current) => removeDraftLine(current, key))}
        onLineAdd={() => setDraft((current) => addDraftLine(current))}
      />
      <FinancialTotalsSummary totals={totals} />
      {totals.flags.length > 0 && !approved ? (
        <label className="field">
          <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />
          Approve with these differences acknowledged
        </label>
      ) : null}
      <div className="money-row">
        <Button variant="primary" onClick={save} disabled={pending || approved}>
          Save changes
        </Button>
        <Button onClick={approve} disabled={pending || approved || status === null}>
          Approve
        </Button>
      </div>
      {message ? <p role="status">{message}</p> : null}
    </section>
  );
}
