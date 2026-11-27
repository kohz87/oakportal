"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { changePasswordAction, type ChangePasswordState } from "./actions/change-password-action";

const INITIAL: ChangePasswordState = {};

export function ChangePasswordForm({ required }: { required: boolean }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, INITIAL);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <AuthCard
      title="Change your password"
      subtitle={
        required
          ? "An admin reset your password, so choose a new one before you continue"
          : "Enter your current password, then choose a new one."
      }
    >
      <form action={formAction} className="auth-f">
        <Field label="Current password">
          <TextInput
            id="currentPassword"
            name="currentPassword"
            type="password"
            placeholder="Current password"
            autoComplete="current-password"
            required
          />
        </Field>
        <Field label="New password">
          <TextInput
            id="newPassword"
            placeholder="New password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Field label="Type it again">
          <TextInput
            id="confirm"
            placeholder="Same password again"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        </Field>
        <PasswordRules password={password} />
        {mismatch ? <AuthNotice tone="bad" title="The two passwords do not match." /> : null}
        {state.error ? <AuthNotice tone="bad" title={state.error} /> : null}
        <Button type="submit" variant="primary" disabled={pending || mismatch}>
          Change password
        </Button>
        {required ? null : <Link href="/">Cancel</Link>}
      </form>
    </AuthCard>
  );
}
