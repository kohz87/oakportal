"use client";

import { useState } from "react";
import { Button, Card, Pill, TextInput } from "@/components/ui";
import { ccEmailProblem } from "../_lib/cc-email-problem";
import { nameFromEmail } from "@/lib/labels/name-from-email";
import { localId } from "../_lib/local-id";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { useReportPending } from "./use-report-pending";

export interface CopyToCardProps {
  copyTo: WizardCopyRecipient[];
  /** The addresses every new envelope starts with; a CC row with one of them says "Always". */
  alwaysCc: string[];
  onChange: (copyTo: WizardCopyRecipient[]) => void;
  onPending: (pending: boolean) => void;
}

// People who get the signed copies when everyone has signed. They do not sign.
export function CopyToCard({ copyTo, alwaysCc, onChange, onPending }: CopyToCardProps) {
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  useReportPending(email.trim() !== "", onPending);
  const always = new Set(alwaysCc.map((address) => address.toLowerCase()));
  return (
    <Card title="Copy when completed (CC)" subtitle="They get the signed documents, not a signing link">
      {copyTo.length > 0 ? (
        <div className="list">
          {copyTo.map((copy) => (
            <div key={copy.id} className="li">
              <span className="a">
                <b>{copy.name}</b>
                <span>{copy.email}</span>
              </span>
              {always.has(copy.email.toLowerCase()) ? <Pill tone="grey">Always</Pill> : null}
              <Button size="sm" aria-label={"Remove " + copy.email} onClick={() => onChange(copyTo.filter((item) => item.id !== copy.id))}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      ) : null}
      <form
        className="esg-inline esg-add-line"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = ccEmailProblem(email, copyTo.map((copy) => copy.email));
          setProblem(found);
          if (found) return;
          const address = email.trim();
          onChange([...copyTo, { id: localId(), name: nameFromEmail(address), email: address }]);
          setEmail("");
        }}
      >
        <TextInput
          type="email"
          aria-label="CC email address"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? "cc-email-problem" : undefined}
          placeholder="email@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setProblem(null);
          }}
        />
        <Button type="submit">Add</Button>
      </form>
      {problem ? (
        <p id="cc-email-problem" role="alert" className="form-error">
          {problem}
        </p>
      ) : null}
    </Card>
  );
}
