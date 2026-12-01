"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { FormError } from "../../../_shared/FormError";
import { createRoleAction } from "../actions/create-role-action";

export interface CreateRoleFormProps {
  onDone: () => void;
}

type CreateState = ActionResult<{ roleId: string }> | null;

export function CreateRoleForm({ onDone }: CreateRoleFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<CreateState, FormData>(createRoleAction, null);
  useSavedToast(state, "Role created");
  useEffect(() => {
    if (state?.ok) {
      onDone();
      router.push("/setup/roles?role=" + state.roleId);
    }
  }, [state, onDone, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="svc-form">
      <Field label="Name">
        <TextInput name="name" required maxLength={60} autoComplete="off" />
      </Field>
      <FieldMessages name="name" messages={errors.name} />
      <Field label="Description">
        <TextArea name="description" rows={2} maxLength={200} />
      </Field>
      <FieldMessages name="description" messages={errors.description} />
      <FormError state={state} summaryOnly />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Create role</Button>
      </div>
    </form>
  );
}
