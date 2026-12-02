"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { changePasswordAction, type ChangePasswordState } from "./actions/change-password-action";
import { visiblePasswordErrors, type PasswordBox } from "./visible-password-errors";

const INITIAL: ChangePasswordState = {};

export function ChangePasswordForm({ required }: { required: boolean }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, INITIAL);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;
  // The boxes edited since the last answer: their old messages are cleared.
  const [editedAt, setEditedAt] = useState<{ state: ChangePasswordState; boxes: PasswordBox[] }>({ state, boxes: [] });
  const edited = editedAt.state === state ? editedAt.boxes : [];
  // The current password is kept in state: a refused or failed submit resets the form, and the person must not have to type it again.
  const [current, setCurrent] = useState("");
  const edit = (box: PasswordBox) => setEditedAt({ state, boxes: edited.includes(box) ? edited : [...edited, box] });
  const errors = visiblePasswordErrors(state, edited);
  // The summary line is only for an error that belongs to no box; a box's message going away on edit must not bring it back.
  const hasBoxError = Object.keys(state.fieldErrors ?? {}).length > 0;

  return (
    <AuthCard
      title="Change your password"
      subtitle={
        required
          ? "An admin reset your password, so choose a new one before you continue"
          : "Enter your current password, then choose a new one."
      }
    >
      <form action={formAction} className="auth-f" noValidate>
        <Field label="Current password">
          <PasswordInput
            id="currentPassword"
            name="currentPassword"
            placeholder="Current password"
            autoComplete="current-password"
            required
            value={current}
            aria-invalid={errors.currentPassword ? true : undefined}
            onChange={(event) => {
              setCurrent(event.target.value);
              edit("currentPassword");
            }}
          />
          <FieldMessages messages={errors.currentPassword ? [errors.currentPassword] : undefined} />
        </Field>
        <Field label="New password">
          <PasswordInput
            id="newPassword"
            placeholder="New password"
            name="newPassword"
            autoComplete="new-password"
            required
            value={password}
            aria-invalid={errors.newPassword ? true : undefined}
            onChange={(event) => {
              setPassword(event.target.value);
              edit("newPassword");
            }}
          />
          <FieldMessages messages={errors.newPassword ? [errors.newPassword] : undefined} />
        </Field>
        <Field label="Type it again">
          <PasswordInput
            id="confirm"
            placeholder="Same password again"
            name="confirm"
            autoComplete="new-password"
            required
            value={confirm}
            aria-invalid={errors.confirm || mismatch ? true : undefined}
            onChange={(event) => {
              setConfirm(event.target.value);
              edit("confirm");
            }}
          />
          <FieldMessages messages={mismatch ? ["The two passwords do not match."] : errors.confirm ? [errors.confirm] : undefined} />
        </Field>
        <PasswordRules password={password} />
        {state.error && !hasBoxError ? <AuthNotice tone="bad" title={state.error} /> : null}
        <Button type="submit" variant="primary" disabled={pending || mismatch}>
          Change password
        </Button>
        {required ? null : <Link href="/">Cancel</Link>}
      </form>
    </AuthCard>
  );
}
