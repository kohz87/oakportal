"use client";

import { useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { Button, Card, Field, TextInput } from "@/components/ui";

export interface ManualSignerFormProps {
  onAdd: (input: { name: string; role: string; email: string }) => void;
}

// Someone who is not in Contacts. Email is optional when the link is shared by hand.
export function ManualSignerForm({ onAdd }: ManualSignerFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Signer");
  const [email, setEmail] = useState("");
  const [missing, setMissing] = useState(false);
  const [emailBad, setEmailBad] = useState(false);
  return (
    <Card title="Someone else" subtitle="Email is optional when you share the link yourself">
      <form
        className="grid esg-form-end"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const nameMissing = !name.trim();
          const badEmail = email.trim() !== "" && !isPlausibleEmail(email.trim());
          setMissing(nameMissing);
          setEmailBad(badEmail);
          if (nameMissing || badEmail) return;
          onAdd({ name: name.trim(), role: role.trim() || "Signer", email: email.trim() });
          setName("");
          setEmail("");
        }}
      >
        <Field label="Name">
          <TextInput name="name" value={name} onChange={(event) => { setName(event.target.value); setMissing(false); }} required aria-invalid={missing ? true : undefined} />
          {missing ? <FieldMessages name="name" messages={["Enter the signer's name."]} /> : null}
        </Field>
        <Field label="Role">
          <TextInput value={role} onChange={(event) => setRole(event.target.value)} />
        </Field>
        <Field label="Email (optional)">
          <TextInput type="email" name="email" placeholder="name@client.example" value={email} onChange={(event) => { setEmail(event.target.value); setEmailBad(false); }} aria-invalid={emailBad ? true : undefined} />
          {emailBad ? <FieldMessages name="email" messages={["Enter an email address like name@example.com."]} /> : null}
        </Field>
        <Button type="submit" icon="plus">
          Add signer
        </Button>
      </form>
    </Card>
  );
}
