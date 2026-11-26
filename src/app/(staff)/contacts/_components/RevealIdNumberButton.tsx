"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { revealIdNumberAction } from "../actions/reveal-id-number-action";

const REVEAL_MS = 30000;

// Shows the masked ID number. Reveal fetches the full number (an audited call) and hides it again after 30 seconds.
export function RevealIdNumberButton({ contactId, maskedValue }: { contactId: string; maskedValue: string | null }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (revealed === null) return;
    const timer = window.setTimeout(() => setRevealed(null), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  if (!maskedValue) return <span>Not recorded</span>;

  function reveal() {
    setError(null);
    startTransition(async () => {
      const result = await revealIdNumberAction(contactId);
      if (result.ok) setRevealed(result.idNumber);
      else setError(result.error);
    });
  }

  return (
    <span className="contact-inline">
      <span className="contact-id">{revealed ?? maskedValue}</span>
      {revealed ? (
        <Button size="sm" icon="lock" onClick={() => setRevealed(null)}>
          Hide
        </Button>
      ) : (
        <Button size="sm" icon="eye" onClick={reveal} disabled={pending}>
          Reveal
        </Button>
      )}
      {revealed ? <span className="contact-hint">Logged in the audit trail · hides again after 30 seconds</span> : null}
      {error ? <p className="contact-error" role="alert">{error}</p> : null}
    </span>
  );
}
