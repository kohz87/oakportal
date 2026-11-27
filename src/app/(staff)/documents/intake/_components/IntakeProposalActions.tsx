"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { acceptAndApplyAction } from "../actions/accept-and-apply-action";
import { rejectProposalAction } from "../actions/reject-proposal-action";

export interface IntakeProposalActionsProps {
  proposalId: string;
  acceptedCount: number;
  total: number;
  // Agent changes nobody has accepted or rejected yet; Apply waits until there are none.
  needDecision: number;
  // Every change the page shows, so Apply accepts and applies exactly these.
  fieldIds: string[];
}

// Reject all and Apply accepted changes for one intake item. Plain data changes start accepted; agent changes need their own Accept first.
export function IntakeProposalActions({ proposalId, acceptedCount, total, needDecision, fieldIds }: IntakeProposalActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: string; message?: string }>, leaveItem: boolean) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong. Try again.");
        return;
      }
      if (result.message) setNotice(result.message);
      // With a message (partial failure) the person stays on the item and reads the note there.
      if (leaveItem && !result.message) router.replace("/documents/intake");
      router.refresh();
    });
  }

  // One server step accepts the changes shown as accepted and applies them; if it fails, nothing is left accepted.
  const applyAccepted = () => acceptAndApplyAction(proposalId, fieldIds);

  return (
    <span className="stack intake-actions">
      <span className="acts">
        <span className="foot-note">{acceptedCount} of {total} changes accepted</span>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => rejectProposalAction(proposalId), true)}>
          Reject all
        </Button>
        <Button variant="primary" disabled={pending || acceptedCount === 0 || needDecision > 0} onClick={() => run(applyAccepted, true)}>
          Apply accepted changes
        </Button>
      </span>
      {needDecision > 0 ? (
        <span className="foot-note">
          {needDecision === 1 ? "1 change from an agent needs your Accept or Reject" : needDecision + " changes from an agent need your Accept or Reject"} before you can apply.
        </span>
      ) : null}
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
      {notice ? <span role="status" className="foot-note">{notice}</span> : null}
    </span>
  );
}
