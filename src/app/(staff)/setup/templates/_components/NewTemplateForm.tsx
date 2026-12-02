"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { createTemplateAction } from "../actions/create-template-action";

// The name step of creating a template. Nothing is created until Create is pressed.
export function NewTemplateForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await createTemplateAction({ name });
      if (result.ok && result.id) {
        router.push("/setup/templates/" + result.id);
        return;
      }
      setError(result.fieldErrors?.name?.[0] ?? result.error ?? "The template could not be created.");
    });
  };
  return (
    <form onSubmit={submit} className="stack" noValidate>
      <Field label="Name">
        <TextInput name="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending || !name.trim()}>
          Create template
        </Button>
      </div>
    </form>
  );
}
