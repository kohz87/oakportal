"use client";

import { useState } from "react";
import { Button, Card, Field, TextInput } from "@/components/ui";

export interface ManualSignerFormProps {
  onAdd: (input: { name: string; role: string; email: string }) => void;
}

// Someone who is not in Contacts. Email is optional when the link is shared by hand.
export function ManualSignerForm({ onAdd }: ManualSignerFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Signer");
  const [email, setEmail] = useState("");
  return (
    <Card title="Someone else" subtitle="Email is optional when you share the link yourself">
      <form
        className="grid esg-form-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          onAdd({ name: name.trim(), role: role.trim() || "Signer", email: email.trim() });
          setName("");
          setEmail("");
        }}
      >
        <Field label="Name">
          <TextInput value={name} onChange={(event) => setName(event.target.value)} required />
        </Field>
        <Field label="Role">
          <TextInput value={role} onChange={(event) => setRole(event.target.value)} />
        </Field>
        <Field label="Email (optional)">
          <TextInput type="email" placeholder="name@client.example" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        <Button type="submit" icon="plus">
          Add signer
        </Button>
      </form>
    </Card>
  );
}
