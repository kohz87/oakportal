"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { RoleSummary } from "@/server/admin-identity/role-summary";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { renameRoleAction } from "../actions/rename-role-action";

export interface RenameRoleFormProps {
  role: RoleSummary;
  onDone: () => void;
}

export function RenameRoleForm({ role, onDone }: RenameRoleFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(renameRoleAction, null);
  useSavedToast(state, "Role renamed");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="roleId" value={role.id} />
      <Field label="Name">
        <TextInput name="name" required maxLength={60} defaultValue={role.name} />
      </Field>
      <FormError state={state} />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Save name</Button>
      </div>
    </form>
  );
}
