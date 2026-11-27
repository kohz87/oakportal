"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { signInAction, type SignInState } from "./actions/sign-in-action";

const INITIAL: SignInState = {};

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL);
  return (
    <form action={formAction} className="auth-f">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <TextInput id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Password">
        <TextInput id="password" name="password" type="password" autoComplete="current-password" required />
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
