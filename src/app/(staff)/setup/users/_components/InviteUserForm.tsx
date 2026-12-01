"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { FormError } from "../../../_shared/FormError";
import { inviteUserAction } from "../actions/invite-user-action";

export interface InviteUserFormProps {
  roles: readonly SelectOption[];
  onDone: () => void;
}

type InviteState = ActionResult<{ emailSent: boolean }> | null;

// Name, email and role. The invitation mail carries the set-password link; if it could not be sent, the form says so.
export function InviteUserForm({ roles, onDone }: InviteUserFormProps) {
  const [state, formAction, pending] = useActionState<InviteState, FormData>(inviteUserAction, null);
  useSavedToast(state?.ok && state.emailSent ? state : null, "Invitation sent");
  useEffect(() => {
    if (state?.ok && state.emailSent) onDone();
  }, [state, onDone]);
  // No role is pre-selected: the person sending the invite has to pick one on purpose.
  const roleChoices: SelectOption[] = [{ value: "", label: "Choose a role", disabled: true }, ...roles];
  const errors = state && !state.ok ? state.fieldErrors : {};
  const notSent = state?.ok === true && !state.emailSent;
  return (
    <form action={formAction} className="svc-form">
      <Field label="Name">
        <TextInput name="name" required maxLength={120} autoComplete="off" />
      </Field>
      <FieldMessages name="name" messages={errors.name} />
      <Field label="Email">
        <TextInput name="email" type="email" required maxLength={254} autoComplete="off" />
      </Field>
      <FieldMessages name="email" messages={errors.email} />
      <Field label="Role">
        <SelectInput name="roleId" options={roleChoices} defaultValue="" required />
      </Field>
      <FieldMessages name="roleId" messages={errors.roleId} />
      {notSent ? (
        <p className="foot-note" role="status">
          The invitation is saved, but the email could not be sent. The person can use Forgot password on the sign-in page to set a password.
        </p>
      ) : null}
      <FormError state={state} summaryOnly />
      <div className="svc-actions">
        {notSent ? (
          <Button variant="primary" onClick={onDone}>Done</Button>
        ) : (
          <>
            <Button onClick={onDone}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={pending}>Send invitation</Button>
          </>
        )}
      </div>
    </form>
  );
}
