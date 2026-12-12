"use client";

import { useEffect, useState } from "react";
import { Card, ListRow } from "@/components/ui";
import type { OutboundPerson } from "@/server/esigning/build-outbound-plan";
import { loadOutboundPlanAction } from "../actions/load-outbound-plan-action";

// "Who gets what" on the review step: each person, their address, what they receive and when, and the exact text of each mail.
export function OutboundCard({ envelopeId }: { envelopeId: string }) {
  const [plan, setPlan] = useState<{ mailOff: boolean; people: OutboundPerson[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadOutboundPlanAction({ envelopeId })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setPlan({ mailOff: result.mailOff, people: result.people });
        else setError(result.error);
      })
      // The call itself can fail (offline, or during an update): say so instead of loading for ever.
      .catch(() => {
        if (!cancelled) setError("The list could not be loaded. Check your connection and open this step again.");
      });
    return () => {
      cancelled = true;
    };
  }, [envelopeId]);
  return (
    <Card title="Who gets what" subtitle="What each person receives, and when, with the exact text of each email.">
      {error ? <p className="form-error">{error}</p> : null}
      {!plan && !error ? <p>Loading...</p> : null}
      {plan?.mailOff ? <p>Email is not set up here: nothing will leave this computer.</p> : null}
      {plan ? <p className="foot-note">The sender gets no automatic copy unless they are in this list.</p> : null}
      {plan
        ? plan.people.map((person) => (
            <div key={person.key}>
              <ListRow title={person.name} subtitle={person.address} />
              <ul>
                {person.receives.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {person.previews.map((preview) => (
                <details key={person.key + preview.label}>
                  <summary>{"Preview: " + preview.label}</summary>
                  <p>{"Subject: " + preview.subject}</p>
                  <div className="esg-pre">{preview.text}</div>
                </details>
              ))}
            </div>
          ))
        : null}
    </Card>
  );
}
