"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { failureMessages } from "../../_shared/field-error-messages";
import { createPipelineAction } from "../actions/create-pipeline-action";

export interface NewPipelineFormProps {
  onCancel: () => void;
}

// Creates a pipeline, then opens its builder.
export function NewPipelineForm({ onCancel }: NewPipelineFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult<{ pipelineId: string }> | null, FormData>(
    createPipelineAction,
    null,
  );
  useSavedToast(state, "Pipeline created");
  useEffect(() => {
    if (state && state.ok) router.push("/pipelines/" + state.pipelineId);
  }, [state, router]);
  const messages = failureMessages(state);
  return (
    <form action={formAction} className="stack">
      <Field label="Name">
        <TextInput name="name" required maxLength={200} />
      </Field>
      <Field label="Description (optional)">
        <TextArea name="description" rows={2} maxLength={2000} />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Creating…" : "Create pipeline"}
        </Button>
      </div>
    </form>
  );
}
