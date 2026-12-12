"use client";

import { Card, Field, SegmentedControl, TextArea, TextInput } from "@/components/ui";
import { linkModeEmails } from "../_lib/link-mode-emails";
import type { DeliveryChoice, WizardDelivery } from "../_lib/wizard-types";

export interface DeliveryMethodCardProps {
  delivery: WizardDelivery;
  signers: { name: string; email: string }[];
  /** How many people are in CC. */
  copyCount: number;
  /** You have an address the completion copy can be mailed to. */
  senderMailed: boolean;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// How signers get the envelope: links you share yourself (the default), or email from the system.
export function DeliveryMethodCard({ delivery, signers, copyCount, senderMailed, onChange }: DeliveryMethodCardProps) {
  const signersWithoutEmail = signers.filter((signer) => !signer.email.trim()).map((signer) => signer.name);
  const stillSent = linkModeEmails({
    access: delivery.access,
    notifySignersOnCompletion: delivery.notifySignersOnCompletion,
    copyCcOnCompletion: delivery.copyCcOnCompletion,
    signerEmails: signers.map((signer) => signer.email),
    ccCount: copyCount,
    senderMailed,
  });
  return (
    <Card title="How signers get it">
      <SegmentedControl
        label="Delivery"
        value={delivery.method}
        onChange={(value) => onChange({ method: value as DeliveryChoice })}
        items={[
          { value: "link", label: "I'll share the links myself" },
          { value: "email", label: "Email the signers" },
        ]}
      />
      {delivery.method === "link" ? (
        <>
          <p className="foot-note">
            After you create the envelope, each signer gets their own link. Copy it into WhatsApp, Teams, SMS or any chat.
            No invitation email.
          </p>
          {stillSent.length === 0 ? (
            <p className="foot-note">No email is sent to signers or people in CC.</p>
          ) : (
            <div className="foot-note">
              Emails that still go out:
              <ul>
                {stillSent.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="foot-note">Every signer needs an email address.</p>
          {signersWithoutEmail.length > 0 ? (
            <p className="foot-note esg-amber">
              {"No email for " + signersWithoutEmail.join(", ") + ". Add it on the signers step before sending."}
            </p>
          ) : null}
          <Field label="Subject">
            <TextInput value={delivery.subject} onChange={(event) => onChange({ subject: event.target.value })} />
          </Field>
          <Field label="Message">
            <TextArea rows={6} value={delivery.message} onChange={(event) => onChange({ message: event.target.value })} />
          </Field>
        </>
      )}
    </Card>
  );
}
