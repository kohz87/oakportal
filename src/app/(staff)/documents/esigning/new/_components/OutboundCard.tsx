"use client";

import { useEffect, useState } from "react";
import { Card, ListRow } from "@/components/ui";
import type { OutboundPerson } from "@/server/esigning/build-outbound-plan";
import { loadOutboundPlanAction } from "../actions/load-outbound-plan-action";

// "Who gets what" on the review step: each person, their address, what they receive and when, and the exact text of each mail.
export function OutboundCard({ envelopeId }: { envelopeId: string }) {
  const [plan, setPlan] = useState<{ mailOff: boolean; senderMailed: boolean; linksOn: boolean; people: OutboundPerson[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadOutboundPlanAction({ envelopeId })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setPlan({ mailOff: result.mailOff, senderMailed: result.senderMailed, linksOn: result.linksOn, people: result.people });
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
      {plan && !plan.mailOff && plan.senderMailed ? (
        <p className="foot-note">
          The sender always gets every signed document.
        </p>
      ) : null}
      {plan
        ? plan.people.map((person) => (
            <div key={person.key}>
              <ListRow title={person.name} subtitle={person.address} />
              <ul>
                {person.receives.map((line, index) => (
                  <li key={index}>
                    {line.text}
                    {line.documents ? (
                      <ul>
                        {line.documents.map((name, at) => (
                          <li key={at}>{name}</li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
              {person.previews.map((preview, index) => (
                <details key={person.key + preview.label + index}>
                  <summary>{"Preview: " + preview.label}</summary>
                  <p>{"Subject: " + preview.subject}</p>
                  <div className="esg-pre">{preview.text}</div>
                </details>
              ))}
            </div>
          ))
        : null}
      {plan && !plan.mailOff ? (
        <p className="foot-note">
          {plan.linksOn
            ? "Files too large to attach are sent as download links instead."
            : "Files too large to attach cannot be linked: no public address is set up."}
        </p>
      ) : null}
    </Card>
  );
}
