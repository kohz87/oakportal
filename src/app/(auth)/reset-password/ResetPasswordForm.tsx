"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordRules } from "@/components/auth/PasswordRules";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { resetPasswordAction, type ResetPasswordState } from "./actions/reset-password-action";

const INITIAL: ResetPasswordState = {};

export function ResetPasswordForm({ token, email }: { token: string; email: string | null }) {
  const { state, blocked, formProps } = useKeptForm(resetPasswordAction, INITIAL);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <AuthCard title="Choose a new password" subtitle={email ? "For " + email : "Use a password that passes every rule below."}>
      <form {...formProps} className="auth-f">
        <input type="hidden" name="token" value={token} />
        <Field label="New password">
          <PasswordInput
            id="password"
            placeholder="New password"
            name="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={state.fieldErrors?.password ? true : undefined}
          />
          <FieldMessages name="password" messages={state.fieldErrors?.password} />
        </Field>
        <Field label="Type it again">
          <PasswordInput
            id="confirm"
            placeholder="Same password again"
            name="confirm"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            aria-invalid={state.fieldErrors?.confirm ? true : undefined}
          />
          <FieldMessages name="confirm" messages={state.fieldErrors?.confirm} />
        </Field>
        <PasswordRules password={password} />
        {mismatch ? <AuthNotice tone="bad" title="The two passwords do not match." /> : null}
        {state.error ? <AuthNotice tone="bad" title={state.error} /> : null}
        <Button type="submit" variant="primary" disabled={blocked || mismatch}>
          Set new password
        </Button>
      </form>
    </AuthCard>
  );
}
