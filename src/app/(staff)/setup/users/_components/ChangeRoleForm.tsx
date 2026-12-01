"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import type { MemberRow } from "../_lib/to-member-rows";
import { updateMemberRoleAction } from "../actions/update-member-role-action";

export interface ChangeRoleFormProps {
  member: MemberRow;
  roles: readonly SelectOption[];
  onDone: () => void;
}

export function ChangeRoleForm({ member, roles, onDone }: ChangeRoleFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(updateMemberRoleAction, null);
  useSavedToast(state, "Role changed");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="userId" value={member.userId} />
      <Field label="Role">
        <SelectInput name="roleId" defaultValue={member.roleId} options={roles} />
      </Field>
      <FormError state={state} />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Save role</Button>
      </div>
    </form>
  );
}
