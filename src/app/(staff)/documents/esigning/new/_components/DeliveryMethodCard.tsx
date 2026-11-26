"use client";

import { Card, Field, SegmentedControl, TextArea, TextInput } from "@/components/ui";
import type { DeliveryChoice, WizardDelivery } from "../_lib/wizard-types";

export interface DeliveryMethodCardProps {
  delivery: WizardDelivery;
  signersWithoutEmail: string[];
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// How signers get the envelope: links you share yourself (the default), or email from the system.
export function DeliveryMethodCard({ delivery, signersWithoutEmail, onChange }: DeliveryMethodCardProps) {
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
        <p className="foot-note">
          After you create the envelope, each signer gets their own link. Copy it into WhatsApp, Teams, SMS or any chat.
          Nothing is emailed.
        </p>
      ) : (
        <>
          {signersWithoutEmail.length > 0 ? (
            <p className="foot-note esg-amber">
              {"No email for " + signersWithoutEmail.join(", ") + ". They will get a link to share instead."}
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
