"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { createFormAction } from "../actions/create-form-action";

// The name step of creating a form. Nothing is created until Create is pressed; the builder opens afterwards.
export function NewFormForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("");
  // Set before the navigation starts, so a second press cannot make a second draft while the builder route loads.
  const [created, setCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (created) return;
    setError(null);
    start(async () => {
      const result = await createFormAction({ title });
      if (result?.ok && result.formId) {
        setCreated(true);
        router.push("/documents/forms/" + result.formId + "/builder");
        return;
      }
      setError(result && !result.ok ? (result.fieldErrors?.title?.[0] ?? result.error) : "The form could not be created.");
    });
  };
  return (
    <form onSubmit={submit} className="stack" noValidate>
      <Field label="Name">
        <TextInput name="title" required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending || created || !title.trim()}>
          Create form
        </Button>
      </div>
    </form>
  );
}
