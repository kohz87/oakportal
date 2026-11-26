"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { acceptAllAction } from "../actions/accept-all-action";
import { applyProposalAction } from "../actions/apply-proposal-action";
import { rejectProposalAction } from "../actions/reject-proposal-action";

export interface IntakeProposalActionsProps {
  proposalId: string;
  acceptedCount: number;
  total: number;
  pendingCount: number;
}

// Accept all, Reject all and Apply accepted changes for one intake item.
export function IntakeProposalActions({ proposalId, acceptedCount, total, pendingCount }: IntakeProposalActionsProps) {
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

  return (
    <span className="stack intake-actions">
      <span className="acts">
        <span className="foot-note">{acceptedCount} of {total} changes accepted</span>
        <Button size="sm" disabled={pending || pendingCount === 0} onClick={() => run(() => acceptAllAction(proposalId), false)}>
          Accept all
        </Button>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => rejectProposalAction(proposalId), true)}>
          Reject all
        </Button>
        <Button variant="primary" disabled={pending || pendingCount > 0 || acceptedCount === 0} onClick={() => run(() => applyProposalAction(proposalId), true)}>
          Apply accepted changes
        </Button>
      </span>
      {pendingCount > 0 ? <span className="foot-note">Accept or reject the {pendingCount} open change(s) before applying.</span> : null}
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
      {notice ? <span role="status" className="foot-note">{notice}</span> : null}
    </span>
  );
}
