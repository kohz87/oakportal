"use client";

import { useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { Button, Card, Field, TextInput } from "@/components/ui";
import { useReportPending } from "./use-report-pending";

export interface ManualSignerFormProps {
  /** Adds the person; a returned sentence says why they were not added, and the typed values stay. */
  onAdd: (input: { name: string; role: string; email: string }) => string | void;
  onPending: (pending: boolean) => void;
}

// Someone who is not in Contacts. Email is optional when the link is shared by hand.
export function ManualSignerForm({ onAdd, onPending }: ManualSignerFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Signer");
  const [email, setEmail] = useState("");
  const [missing, setMissing] = useState(false);
  const [emailBad, setEmailBad] = useState(false);
  const [refused, setRefused] = useState("");
  useReportPending(name.trim() !== "" || email.trim() !== "", onPending);
  return (
    <Card title="Someone else" subtitle="Email is optional when you share the link yourself">
      <form
        className="grid esg-signer-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const nameMissing = !name.trim();
          const badEmail = email.trim() !== "" && !isPlausibleEmail(email.trim());
          setMissing(nameMissing);
          setEmailBad(badEmail);
          if (nameMissing || badEmail) return;
          const answer = onAdd({ name: name.trim(), role: role.trim() || "Signer", email: email.trim() });
          setRefused(answer || "");
          if (answer) return;
          setName("");
          setEmail("");
        }}
      >
        <Field label="Name">
          <TextInput name="name" value={name} onChange={(event) => { setName(event.target.value); setMissing(false); setRefused(""); }} required aria-invalid={missing ? true : undefined} />
          {missing ? <FieldMessages name="name" messages={["Enter the signer's name."]} /> : null}
        </Field>
        <Field label="Role">
          <TextInput value={role} onChange={(event) => setRole(event.target.value)} />
        </Field>
        {/* Email and the button are one cell, on shared rows: the button sits beside the box, and a message goes under the box only. */}
        <div className="esg-email-line">
          <Field label="Email (optional)">
            <TextInput type="email" name="email" placeholder="name@client.example" value={email} onChange={(event) => { setEmail(event.target.value); setEmailBad(false); setRefused(""); }} aria-invalid={emailBad ? true : undefined} />
            {emailBad ? <FieldMessages name="email" messages={["Enter an email address like name@example.com."]} /> : null}
          </Field>
          <Button type="submit" icon="plus" className="esg-add-signer">
            Add signer
          </Button>
        </div>
        {refused ? (
          <p className="form-error full" role="alert">
            {refused}
          </p>
        ) : null}
      </form>
    </Card>
  );
}
