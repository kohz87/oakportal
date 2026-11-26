"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { disconnectScoreAction } from "../actions/disconnect-score-action";

// Disconnects Score after a confirmation; its token is revoked.
export function DisconnectScoreButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const disconnect = () => {
    if (!window.confirm("Disconnect Score? Its token is revoked and Score stops working in this workspace.")) return;
    start(async () => {
      const result = await disconnectScoreAction();
      setError(result.ok ? null : result.error ?? "Score could not be disconnected.");
      router.refresh();
    });
  };
  return (
    <div className="stack">
      <div className="acts">
        <Button variant="danger" icon="plug" disabled={pending} onClick={disconnect}>
          Disconnect Score
        </Button>
      </div>
      {error ? <p role="alert" className="notice">{error}</p> : null}
    </div>
  );
}
