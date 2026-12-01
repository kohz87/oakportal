"use client";

import { Button } from "@/components/ui";
import { hidesInText } from "../../_shared/hides-in-text";
import { RevealReasonForm } from "../../_shared/RevealReasonForm";
import { useRevealFlow } from "../../_shared/use-reveal-flow";
import { revealIdNumberAction } from "../actions/reveal-id-number-action";

// Shows the masked ID number. Reveal asks why the full number is needed, fetches it (an audited call, with the reason) and hides it
// again after 30 seconds, when the tab is hidden, or on Hide now.
export function RevealIdNumberButton({
  contactId,
  maskedValue,
  typeLabel,
}: {
  contactId: string;
  maskedValue: string | null;
  /** The ID type (NRIC, Passport), shown in front of the number so the two read as one value. */
  typeLabel?: string;
}) {
  const flow = useRevealFlow<string>(async (reason) => {
    const result = await revealIdNumberAction(contactId, reason);
    return result.ok ? { ok: true, value: result.idNumber } : { ok: false, error: result.error };
  });

  if (!maskedValue) return <span>Not recorded</span>;

  return (
    <span className="contact-inline">
      <span className="contact-id">{(typeLabel ? typeLabel + " " : "") + (flow.value ?? maskedValue)}</span>
      {flow.phase === "shown" ? (
        <Button id={flow.hideId} size="sm" icon="lock" onClick={flow.hide}>
          Hide now
        </Button>
      ) : (
        <Button id={flow.triggerId} size="sm" icon="eye" onClick={flow.ask} aria-expanded={flow.phase === "asking"}>
          Reveal
        </Button>
      )}
      {flow.phase === "shown" ? (
        <span className="foot-note" aria-hidden="true">
          {hidesInText(flow.secondsLeft)} · logged in the audit trail
        </span>
      ) : null}
      {flow.phase === "asking" ? <RevealReasonForm onSubmit={flow.submit} onCancel={flow.cancel} pending={flow.pending} error={flow.error} /> : null}
      <span className="sr-only" aria-live="polite">
        {flow.announcement}
      </span>
    </span>
  );
}
