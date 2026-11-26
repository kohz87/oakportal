"use client";

import { useState } from "react";
import { Button, Card, EmptyState, TextInput } from "@/components/ui";
import { nameFromEmail } from "../_lib/name-from-email";
import { localId } from "../_lib/local-id";
import type { WizardCopyRecipient } from "../_lib/wizard-types";

export interface CopyToCardProps {
  copyTo: WizardCopyRecipient[];
  onChange: (copyTo: WizardCopyRecipient[]) => void;
}

// People who get the signed copies when everyone has signed. They do not sign.
export function CopyToCard({ copyTo, onChange }: CopyToCardProps) {
  const [email, setEmail] = useState("");
  return (
    <Card title="Copy when completed (CC)" subtitle="They get the signed documents, not a signing link">
      {copyTo.length === 0 ? <EmptyState title="No one in CC" /> : null}
      <div className="list">
        {copyTo.map((copy) => (
          <div key={copy.id} className="li">
            <span className="a">
              <b>{copy.name}</b>
              <span>{copy.email}</span>
            </span>
            <Button size="sm" onClick={() => onChange(copyTo.filter((item) => item.id !== copy.id))}>
              Remove
            </Button>
          </div>
        ))}
      </div>
      <form
        className="esg-inline"
        onSubmit={(event) => {
          event.preventDefault();
          const address = email.trim();
          if (!address) return;
          onChange([...copyTo, { id: localId(), name: nameFromEmail(address), email: address }]);
          setEmail("");
        }}
      >
        <TextInput type="email" required placeholder="email@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button size="sm" type="submit">
          Add
        </Button>
      </form>
    </Card>
  );
}
