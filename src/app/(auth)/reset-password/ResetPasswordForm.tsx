"use client";

import { useActionState, useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { resetPasswordAction, type ResetPasswordState } from "./actions/reset-password-action";

const INITIAL: ResetPasswordState = {};

export function ResetPasswordForm({ token, email }: { token: string; email: string | null }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, INITIAL);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <AuthCard title="Choose a new password" subtitle={email ? "For " + email : "Use a password that passes every rule below."}>
      <form action={formAction} className="auth-f">
        <input type="hidden" name="token" value={token} />
        <Field label="New password">
          <TextInput
            id="password"
            placeholder="New password"
            name="password"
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
          Set new password
        </Button>
      </form>
    </AuthCard>
  );
}
