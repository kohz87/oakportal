"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { requestResetAction, type RequestResetState } from "./actions/request-reset-action";

const INITIAL: RequestResetState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, INITIAL);

  if (state.sent) {
    return (
      <AuthCard
        title="Check your email"
        subtitle="If that address has an account, a reset link is on its way. It works for 30 minutes."
        foot={<Link href="/login">Back to sign in</Link>}
      >
        <div className="auth-f">
          <ButtonLink href="/login" variant="primary">
            Back to sign in
          </ButtonLink>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="We will email you a link to choose a new one"
      foot={<Link href="/login">Back to sign in</Link>}
    >
      <form action={formAction} className="auth-f">
        <Field label="Work email">
          <TextInput id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Button type="submit" variant="primary" disabled={pending}>
          Send reset link
        </Button>
      </form>
    </AuthCard>
  );
}
