"use client";

import { Button, Card, KeyValue } from "@/components/ui";
import { RevealReasonForm } from "@/app/(staff)/_shared/RevealReasonForm";
import { hidesInText } from "@/app/(staff)/_shared/hides-in-text";
import { useRevealFlow } from "@/app/(staff)/_shared/use-reveal-flow";
import type { RevealedAnswer } from "@/server/forms/reveal-response-id-numbers";
import { revealResponseIdNumbersAction } from "../actions/reveal-response-id-numbers-action";

// Offered only where the answers hold ID numbers kept as imported (shown masked) and the person may reveal a contact's ID number.
// Reveal asks why the numbers are needed, fetches them (an audited call, with the reason), shows them in their own card and hides
// them again after 30 seconds, when the tab is hidden, or on Hide now.
export function RevealResponseIdsButton({ formId, submissionId }: { formId: string; submissionId: string }) {
  const flow = useRevealFlow<RevealedAnswer[]>(
    async (reason) => {
      const result = await revealResponseIdNumbersAction(formId, submissionId, reason);
      return result.ok ? { ok: true, value: result.answers } : { ok: false, error: result.error };
    },
    (answers) => answers.reduce((total, answer) => total + answer.values.length, 0),
  );

  return (
    <>
      {flow.phase === "shown" ? (
        <Button id={flow.hideId} icon="lock" onClick={flow.hide}>
          Hide now
        </Button>
      ) : (
        <Button id={flow.triggerId} icon="eye" onClick={flow.ask} aria-expanded={flow.phase === "asking"}>
          Reveal ID numbers
        </Button>
      )}
      {flow.phase === "asking" ? <RevealReasonForm onSubmit={flow.submit} onCancel={flow.cancel} pending={flow.pending} error={flow.error} /> : null}
      <span className="sr-only" aria-live="polite">
        {flow.announcement}
      </span>
      {flow.value ? (
        <Card title="ID numbers">
          <KeyValue pairs={flow.value.map((answer) => [answer.label, answer.values.join(", ")] as const)} />
          <p className="foot-note" aria-hidden="true">
            {hidesInText(flow.secondsLeft)} · logged in the audit trail
          </p>
        </Card>
      ) : null}
    </>
  );
}
