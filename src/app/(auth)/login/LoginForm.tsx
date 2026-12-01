"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { signInAction, type SignInState } from "./actions/sign-in-action";

const INITIAL: SignInState = {};

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL);
  // Kept in state: the form is reset after each try, and a wrong password must not make the person type the email again.
  const [email, setEmail] = useState("");
  return (
    <form action={formAction} className="auth-f">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <TextInput id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <div className="auth-row">
        <label className="auth-keep">
          <input type="checkbox" name="remember" defaultChecked /> Keep me signed in
        </label>
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
      {state.error ? <AuthNotice tone="bad" title={state.error} /> : null}
      <Button type="submit" variant="primary" disabled={pending}>
        Sign in
      </Button>
    </form>
  );
}
