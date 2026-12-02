"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import Link from "next/link";
import { useState } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { requestResetAction, type RequestResetState } from "./actions/request-reset-action";

const INITIAL: RequestResetState = {};

// With email off, the link is kept on the server, not sent. Nobody is told, so the person has to ask an admin.
const MAIL_OFF_NOTE = "Email is switched off here, so a reset link is kept on the server instead of being sent to you. Ask an admin to pass it on, or to reset your password for you.";

export function ForgotPasswordForm({ mailOn }: { mailOn: boolean }) {
  const { state, blocked, formProps } = useKeptForm(requestResetAction, INITIAL);
  const [email, setEmail] = useState("");

  if (state.sent) {
    return (
      <AuthCard
        title={mailOn ? "Check your email" : "No email was sent"}
        subtitle={
          mailOn
            ? "If that address has an account, a reset link is on its way. It works for 30 minutes."
            : "Email is switched off here, so nothing reached your inbox and nobody has been told. Ask an admin to pass on the reset link or to reset your password for you."
        }
      >
        <div className="auth-f">
          <ButtonLink href="/login">Back to sign in</ButtonLink>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" subtitle={mailOn ? "We will email you a link to choose a new one" : "Email is switched off here, so a link cannot be emailed to you"}>
      <form {...formProps} className="auth-f">
        {mailOn ? null : (
          <p className="foot-note" role="note">
            <b>Email is switched off.</b> {MAIL_OFF_NOTE}
          </p>
        )}
        <Field label="Work email">
          <TextInput id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={state.fieldErrors?.email ? true : undefined} />
          <FieldMessages name="email" messages={state.fieldErrors?.email} />
        </Field>
        {state.error ? <AuthNotice tone="bad" title={state.error} /> : null}
        <Button type="submit" variant="primary" disabled={blocked}>
          {mailOn ? "Send reset link" : "Request a reset link"}
        </Button>
        <Link href="/login">Back to sign in</Link>
      </form>
    </AuthCard>
  );
}
