"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import type { RoleSummary } from "@/server/admin-identity/role-summary";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { renameRoleAction } from "../actions/rename-role-action";

export interface RenameRoleFormProps {
  role: RoleSummary;
  onDone: () => void;
}

export function RenameRoleForm({ role, onDone }: RenameRoleFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(renameRoleAction, null);
  useSavedToast(state, "Role renamed");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="roleId" value={role.id} />
      <Field label="Name">
        <TextInput name="name" required maxLength={60} defaultValue={role.name} aria-invalid={state && !state.ok && state.fieldErrors.name ? true : undefined} />
        <FieldMessages name="name" messages={state && !state.ok ? state.fieldErrors.name : undefined} />
      </Field>
      <FormError state={state} shownKeys={["name"]} />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Save name</Button>
      </div>
    </form>
  );
}
