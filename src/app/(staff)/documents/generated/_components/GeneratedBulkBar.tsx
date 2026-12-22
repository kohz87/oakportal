"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState } from "react";
import { BulkBar, Button, ConfirmDialog, Dialog, Field, TextArea, useToast } from "@/components/ui";
import { bulkSkipReason, type BulkGeneratedAction } from "@/server/generation/bulk-skip-reason";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";
import { bulkResultText } from "../_lib/bulk-result-text";
import { downloadGeneratedZip } from "../_lib/download-generated-zip";
import { bulkGeneratedAction } from "../actions/bulk-generated-action";
import { sendGeneratedForSigningAction } from "../actions/send-generated-for-signing-action";
import { BulkResultDialog } from "./BulkResultDialog";
import type { GeneratedRow } from "./GeneratedTable";

export interface GeneratedBulkBarProps {
  /** The ticked rows. */
  rows: readonly GeneratedRow[];
  canUpdate: boolean;
  canDelete: boolean;
  canSend: boolean;
  /** Called after a change to the list, once any result is closed. */
  onDone: () => void;
  /** Clears the ticks. */
  onClear: () => void;
}

type Busy = BulkGeneratedAction | "download" | "send" | null;
const BUSY_LABEL: Record<NonNullable<Busy>, string> = {
  finalise: "Finalising...",
  archive: "Archiving...",
  unarchive: "Unarchiving...",
  delete: "Deleting...",
  download: "Downloading...",
  send: "Starting...",
};
const MIN_REASON = 3;
const UNREACHABLE = "Couldn't reach the server. Try again.";

// The actions for the ticked documents. Each action says what it did to each document (the result dialog lists the ones left alone or refused).
export function GeneratedBulkBar({ rows, canUpdate, canDelete, canSend, onDone, onClear }: GeneratedBulkBarProps) {
  const toast = useToast().toast;
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [confirm, setConfirm] = useState<"finalise" | "delete" | null>(null);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<{ summary: string; outcomes: BulkOutcome[]; refresh: boolean; more?: number } | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const can = (action: BulkGeneratedAction) => rows.some((row) => bulkSkipReason(action, row.status) === null);
  const count = rows.length;
  const plural = count === 1 ? "document" : "documents";
  const drafts = rows.filter((row) => bulkSkipReason("finalise", row.status) === null).length;
  const sendable = rows.some((row) => row.status === "FINALIZED");

  async function run(action: BulkGeneratedAction, reasonText?: string) {
    setBusy(action);
    setConfirm(null);
    try {
      const documentIds = rows.map((row) => row.id);
      const outcome = await bulkGeneratedAction({ action, documentIds, reason: reasonText });
      if (!outcome.ok) {
        toast(outcome.error);
        return;
      }
      const summary = bulkResultText(action, outcome.outcomes);
      toast(summary);
      if (outcome.outcomes.some((row) => row.outcome !== "done")) setResult({ summary, outcomes: outcome.outcomes, refresh: true });
      else onDone();
    } catch (err) {
      unstable_rethrow(err);
      toast(UNREACHABLE);
    } finally {
      setBusy(null);
    }
  }

  async function download() {
    setBusy("download");
    const ids = rows.map((row) => row.id);
    const zip = await downloadGeneratedZip(ids);
    setBusy(null);
    if (!zip.ok) {
      toast(zip.error);
      return;
    }
    const why = new Map(zip.skipped.map((row) => [row.id, row.reason]));
    const leftOut = why.size + zip.more;
    const summary = ids.length - leftOut + " downloaded" + (leftOut > 0 ? ", " + leftOut + " left out" : "");
    toast(summary);
    if (why.size > 0) {
      const outcomes = rows
        .filter((row) => why.has(row.id))
        .map((row) => ({ id: row.id, title: row.title, outcome: "refused" as const, reason: why.get(row.id) ?? null, link: null }));
      setResult({ summary, outcomes, refresh: false, more: zip.more });
    }
  }

  async function send() {
    setBusy("send");
    try {
      const outcome = await sendGeneratedForSigningAction(rows.map((row) => row.id));
      if (outcome.ok) {
        // The buttons stay busy while the wizard loads, so a second press cannot start a second envelope.
        router.push("/documents/esigning/new?envelope=" + encodeURIComponent(outcome.envelopeId) + "&back=%2Fdocuments%2Fgenerated");
        return;
      }
      setSendError(outcome.error);
    } catch (err) {
      unstable_rethrow(err);
      toast(UNREACHABLE);
    }
    setBusy(null);
  }

  return (
    <>
      {count > 0 ? (
        <BulkBar count={count} label="Actions for the selected documents">
          {canUpdate && can("finalise") ? (
            <Button size="sm" disabled={busy !== null} onClick={() => setConfirm("finalise")}>
              {busy === "finalise" ? BUSY_LABEL.finalise : "Finalise"}
            </Button>
          ) : null}
          {canUpdate && can("archive") ? (
            <Button size="sm" disabled={busy !== null} onClick={() => run("archive")}>
              {busy === "archive" ? BUSY_LABEL.archive : "Archive"}
            </Button>
          ) : null}
          {canUpdate && can("unarchive") ? (
            <Button size="sm" disabled={busy !== null} onClick={() => run("unarchive")}>
              {busy === "unarchive" ? BUSY_LABEL.unarchive : "Unarchive"}
            </Button>
          ) : null}
          <Button size="sm" disabled={busy !== null} onClick={download}>
            {busy === "download" ? BUSY_LABEL.download : "Download"}
          </Button>
          {canSend && sendable ? (
            <Button size="sm" disabled={busy !== null} onClick={send}>
              {busy === "send" ? BUSY_LABEL.send : "Send for e-signing"}
            </Button>
          ) : null}
          {canDelete && can("delete") ? (
            <Button size="sm" variant="danger" disabled={busy !== null} onClick={() => {
              setReason("");
              setConfirm("delete");
            }}>
              {busy === "delete" ? BUSY_LABEL.delete : "Delete"}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" disabled={busy !== null} onClick={onClear}>
            Clear
          </Button>
        </BulkBar>
      ) : null}
      <ConfirmDialog
        open={confirm === "finalise"}
        title={"Finalise " + drafts + " " + (drafts === 1 ? "document" : "documents") + "?"}
        confirmLabel="Finalise"
        pending={busy !== null}
        onConfirm={() => run("finalise")}
        onCancel={() => setConfirm(null)}
      >
        <p>Each one is locked and filed in its company&apos;s vault.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "delete"}
        title={"Delete " + count + " " + plural + "?"}
        confirmLabel="Delete"
        danger
        pending={busy !== null}
        confirmDisabled={reason.trim().length < MIN_REASON}
        onConfirm={() => run("delete", reason.trim())}
        onCancel={() => setConfirm(null)}
      >
        <ul className="bulk-list">
          {rows.map((row) => (
            <li key={row.id}>{row.title}</li>
          ))}
        </ul>
        <Field label="Reason for deleting">
          <TextArea rows={2} value={reason} maxLength={300} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <p className="foot-note">The reason needs at least {MIN_REASON} characters.</p>
        <p>They move to the recycle bin, where an administrator can restore them. Copies already filed in the company vault or SharePoint stay.</p>
      </ConfirmDialog>
      <Dialog open={sendError !== null} onClose={() => setSendError(null)} label="Can't send for e-signing">
        <h2>Can&apos;t send for e-signing</h2>
        <p>{sendError}</p>
        <div className="acts end">
          <Button variant="primary" onClick={() => setSendError(null)}>
            Close
          </Button>
        </div>
      </Dialog>
      {result ? (
        <BulkResultDialog
          open
          summary={result.summary}
          outcomes={result.outcomes}
          more={result.more}
          onClose={() => {
            const refresh = result.refresh;
            setResult(null);
            if (refresh) onDone();
          }}
        />
      ) : null}
    </>
  );
}
