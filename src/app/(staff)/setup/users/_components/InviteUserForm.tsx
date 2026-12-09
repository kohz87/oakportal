"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { useKeptForm } from "../../../_shared/use-kept-form";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { FormError } from "../../../_shared/FormError";
import { inviteUserAction } from "../actions/invite-user-action";

export interface InviteUserFormProps {
  roles: readonly SelectOption[];
  onDone: () => void;
}

type InviteState = ActionResult<{ emailSent: boolean; emailMaybeSent?: boolean }> | null;

// Name, email and role. The invitation mail carries the set-password link; if it could not be sent, the form says so.
export function InviteUserForm({ roles, onDone }: InviteUserFormProps) {
  const { state, blocked, formProps } = useKeptForm<InviteState>(inviteUserAction, null);
  useSavedToast(state?.ok && state.emailSent ? state : null, "Invitation sent");
  useEffect(() => {
    if (state?.ok && state.emailSent) onDone();
  }, [state, onDone]);
  // No role is pre-selected: the person sending the invite has to pick one on purpose.
  const roleChoices: SelectOption[] = [{ value: "", label: "Choose a role", disabled: true }, ...roles];
  const errors = state && !state.ok ? state.fieldErrors : {};
  const notSent = state?.ok === true && !state.emailSent;
  return (
    <form {...formProps} className="svc-form">
      <Field label="Name">
        <TextInput name="name" required maxLength={120} autoComplete="off" aria-invalid={errors.name?.length ? true : undefined} />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Email">
        <TextInput name="email" type="email" required maxLength={254} autoComplete="off" aria-invalid={errors.email?.length ? true : undefined} />
        <FieldMessages name="email" messages={errors.email} />
      </Field>
      <Field label="Role">
        <SelectInput name="roleId" options={roleChoices} defaultValue="" required aria-invalid={errors.roleId?.length ? true : undefined} />
        <FieldMessages name="roleId" messages={errors.roleId} />
      </Field>
      {notSent ? (
        <p className="foot-note" role="status">
          {state.emailMaybeSent
            ? "The invitation is saved. The email may have been sent: check the Sent Items of the shared mailbox before sending anything again. The person can use Forgot password on the sign-in page to set a password."
            : "The invitation is saved, but the email could not be sent. The person can use Forgot password on the sign-in page to set a password."}
        </p>
      ) : null}
      <FormError state={state} summaryOnly />
      <div className="svc-actions">
        {notSent ? (
          <Button variant="primary" onClick={onDone}>Done</Button>
        ) : (
          <>
            <Button onClick={onDone}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={blocked}>Send invitation</Button>
          </>
        )}
      </div>
    </form>
  );
}
