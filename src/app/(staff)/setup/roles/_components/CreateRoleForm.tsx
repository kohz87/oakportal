"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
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
  const { state, blocked, formProps } = useKeptForm<CreateState>(createRoleAction, null);
  useSavedToast(state, "Role created");
  useEffect(() => {
    if (state?.ok) {
      onDone();
      router.push("/setup/roles?role=" + state.roleId);
    }
  }, [state, onDone, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <Field label="Name">
        <TextInput name="name" required maxLength={60} autoComplete="off" />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Description">
        <TextArea name="description" rows={2} maxLength={200} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <FormError state={state} summaryOnly />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Create role</Button>
      </div>
    </form>
  );
}
