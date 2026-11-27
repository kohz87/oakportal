"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import { disconnectScoreAction } from "../actions/disconnect-score-action";

// "Disconnect Score" for the page head; a confirm dialog first, then the token is revoked.
export function DisconnectScoreButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const disconnect = () => {
    start(async () => {
      const result = await disconnectScoreAction();
      if (result.ok) {
        setError(null);
        setOpen(false);
      } else {
        setError(result.error ?? "Score could not be disconnected.");
      }
      router.refresh();
    });
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Disconnect Score</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Disconnect Score">
        <h2>Disconnect Score?</h2>
        <p className="mut">Its token is revoked and Score stops working in this workspace.</p>
        {error ? <p role="alert" className="form-error">{error}</p> : null}
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Keep</Button>
          <Button variant="danger" disabled={pending} onClick={disconnect}>Disconnect</Button>
        </div>
      </Dialog>
    </>
  );
}
