"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { createFormAction } from "../actions/create-form-action";
import type { FormActionState } from "../_lib/form-action-state";

const START: FormActionState = null;

// The "New form" panel: a name and tags. On success the builder opens for the new draft.
export function NewFormPanel() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createFormAction, START);
  useEffect(() => {
    if (state?.ok && state.formId) router.push("/documents/forms/" + state.formId + "/builder");
  }, [state, router]);
  return (
    <section className="card">
      <h2>New form</h2>
      <form action={formAction} className="stack">
        <Field label="Form name">
          <TextInput name="title" required maxLength={200} placeholder="Client onboarding" />
        </Field>
        <Field label="Tags (optional)">
          <TextInput name="tags" maxLength={300} placeholder="kyc, onboarding" />
        </Field>
        {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
        <div className="tools">
          <Button type="submit" variant="primary" disabled={pending}>Create draft</Button>
        </div>
      </form>
    </section>
  );
}
