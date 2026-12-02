"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormError } from "../../_shared/FormError";
import { createPipelineAction } from "../actions/create-pipeline-action";

export interface NewPipelineFormProps {
  onCancel: () => void;
}

// Creates a pipeline, then opens its builder.
export function NewPipelineForm({ onCancel }: NewPipelineFormProps) {
  const router = useRouter();
  const { state, pending, blocked, formProps } = useKeptForm<ActionResult<{ pipelineId: string }> | null>(
    createPipelineAction,
    null,
  );
  useSavedToast(state, "Pipeline created");
  useEffect(() => {
    if (state && state.ok) router.push("/pipelines/" + state.pipelineId);
  }, [state, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="stack">
      <Field label="Name">
        <TextInput name="name" required maxLength={200} aria-invalid={errors.name ? true : undefined} />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Description (optional)">
        <TextArea name="description" rows={2} maxLength={2000} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <FormError state={state} shownKeys={["name", "description"]} />
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {pending ? "Creating…" : "Create pipeline"}
        </Button>
      </div>
    </form>
  );
}
