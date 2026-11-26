"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { approveAgentAction } from "../actions/approve-agent-action";
import { rejectProposalAction } from "../actions/reject-proposal-action";

export interface IntakeAgentActionsProps {
  proposalId: string;
  canApprove: boolean;
}

// Agent items have no field rows. Approve works only where an applier exists; Reject is always available.
export function IntakeAgentActions({ proposalId, canApprove }: IntakeAgentActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong. Try again.");
        return;
      }
      router.replace("/documents/intake");
      router.refresh();
    });
  }

  return (
    <span className="stack intake-actions">
      {canApprove ? null : <span className="foot-note">This change cannot be applied from the inbox yet. You can only reject it.</span>}
      <span className="acts">
        <Button variant="primary" disabled={pending || !canApprove} onClick={() => run(() => approveAgentAction(proposalId))}>
          Approve
        </Button>
        <Button variant="danger" disabled={pending} onClick={() => run(() => rejectProposalAction(proposalId))}>
          Reject
        </Button>
      </span>
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
    </span>
  );
}
