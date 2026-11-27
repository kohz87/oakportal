"use client";

import { useEffect, useState, useTransition } from "react";
import { Button, Card, KeyValue } from "@/components/ui";
import type { RevealedAnswer } from "@/server/forms/reveal-response-id-numbers";
import { revealResponseIdNumbersAction } from "../actions/reveal-response-id-numbers-action";

const REVEAL_MS = 30000;

// Offered only where the answers hold ID numbers kept as imported (shown masked) and the person may reveal a contact's ID number.
// Reveal fetches the numbers (an audited call), shows them in their own card and hides them again after 30 seconds.
export function RevealResponseIdsButton({ formId, submissionId }: { formId: string; submissionId: string }) {
  const [revealed, setRevealed] = useState<RevealedAnswer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (revealed === null) return;
    const timer = window.setTimeout(() => setRevealed(null), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  function reveal() {
    setError(null);
    startTransition(async () => {
      const result = await revealResponseIdNumbersAction(formId, submissionId);
      if (result.ok) setRevealed(result.answers);
      else setError(result.error);
    });
  }

  return (
    <>
      <Button icon={revealed ? "lock" : "eye"} onClick={revealed ? () => setRevealed(null) : reveal} disabled={pending}>
        {revealed ? "Hide ID numbers" : "Reveal ID numbers"}
      </Button>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {revealed ? (
        <Card title="ID numbers">
          <KeyValue pairs={revealed.map((answer) => [answer.label, answer.values.join(", ")] as const)} />
          <p className="foot-note">Logged in the audit trail · hides again after 30 seconds</p>
        </Card>
      ) : null}
    </>
  );
}
