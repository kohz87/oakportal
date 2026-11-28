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
  approveAction: (input: { documentId: string; acknowledgeFlags: boolean; expectedUpdatedAt: string }) => Promise<FinancialActionResult>;
}

// The review screen for one document's financial reading: header, line items, live totals, save and approve.
export function FinancialReviewForm({ documentId, initial, saveAction, approveAction }: FinancialReviewFormProps) {
  const [draft, setDraft] = useState<FinancialDraft>(() => draftFromView(initial));
  const [status, setStatus] = useState<FinancialReviewStatus | null>(initial?.reviewStatus ?? null);
  // The reading's version as loaded or last saved, and the values that version holds; Approve covers only those.
  const [updatedAt, setUpdatedAt] = useState<string | null>(initial?.updatedAt ?? null);
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(draftToPayload(documentId, draftFromView(initial))));
  const [acknowledged, setAcknowledged] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const totals = computeLiveTotals(draft);
  const approved = status === "APPROVED";
  const unsaved = JSON.stringify(draftToPayload(documentId, draft)) !== savedKey;

  const save = () =>
    startTransition(async () => {
      const payload = draftToPayload(documentId, draft);
      const result = await saveAction({ ...payload, expectedUpdatedAt: updatedAt });
      setMessage(result.message);
      if (result.ok) {
        setStatus("IN_REVIEW");
        setSavedKey(JSON.stringify(payload));
        if (result.updatedAt) setUpdatedAt(result.updatedAt);
      }
    });

  const approve = () =>
    startTransition(async () => {
      if (updatedAt === null) return;
      const result = await approveAction({ documentId, acknowledgeFlags: acknowledged, expectedUpdatedAt: updatedAt });
      setMessage(result.message);
      if (result.ok) setStatus("APPROVED");
    });

  return (
    <section className="stack vault-form vault-form-fin">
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
        <Button onClick={approve} disabled={pending || approved || status === null || updatedAt === null || unsaved}>
          Approve
        </Button>
      </div>
      {status === null ? <p className="mut">Approve turns on once you have saved the details.</p> : null}
      {unsaved && !approved && status !== null ? <p className="mut">Save your changes before approving, so the approval covers what you see.</p> : null}
      {message ? <p role="status">{message}</p> : null}
    </section>
  );
}
