"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, type FormEvent } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { signInAction, type SignInState } from "./actions/sign-in-action";
import { signInProblems, type SignInProblems } from "./sign-in-problems";

const INITIAL: SignInState = {};

// Sign in. Each message has a slot of its own that is always there (the notice's holds two lines, three on a phone, the longest message being "Too many attempts. Try again in 15 minutes."), so the card keeps its height when a message appears or clears. With email off the reset link is not emailed, so plain text says to ask an admin (no link) (and the page under the card says the same).
export function LoginForm({ next, mailOn = true }: { next: string; mailOn?: boolean }) {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL);
  // Kept in state: the form is reset after each try, and a wrong password must not make the person type the email again.
  const [email, setEmail] = useState("");
  // An email typed or autofilled before the page finished loading is in the box but not in state yet: keep it, or the first
  // render after loading would empty the box and sign-in would say "Enter your email address.".
  useEffect(() => {
    const typed = (document.getElementById("email") as HTMLInputElement | null)?.value;
    if (typed) setEmail((current) => current || typed);
  }, []);
  // What the form says now: blanks found before sending, and whether the person has edited a field since the last answer
  // (the server's "incorrect" message is then out of date and goes away).
  const [problems, setProblems] = useState<SignInProblems>({});
  const [editedSince, setEditedSince] = useState<SignInState | null>(null);
  const staleError = editedSince === state;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const found = signInProblems(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
    setProblems(found);
    if (found.email || found.password) {
      event.preventDefault();
      // Focus goes to the first blank, so the person can type at once and a screen reader reads its message.
      document.getElementById(found.email ? "email" : "password")?.focus();
    }
  }

  return (
    <form
      action={formAction}
      className="auth-f"
      noValidate
      onSubmit={onSubmit}
      onChange={(event) => {
        setEditedSince(state);
        const field = (event.target as unknown as { name?: string }).name as keyof SignInProblems;
        if (problems[field]) setProblems({ ...problems, [field]: undefined });
      }}
    >
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <TextInput id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={problems.email ? true : undefined} aria-describedby={problems.email ? "email-problem" : undefined} />
        <span className="auth-slot">{problems.email ? <span className="form-error" id="email-problem" role="alert">{problems.email}</span> : null}</span>
      </Field>
      <Field label="Password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required aria-invalid={problems.password ? true : undefined} aria-describedby={problems.password ? "password-problem" : undefined} />
        <span className="auth-slot">{problems.password ? <span className="form-error" id="password-problem" role="alert">{problems.password}</span> : null}</span>
      </Field>
      <div className="auth-row">
        <label className="auth-keep">
          <input type="checkbox" name="remember" defaultChecked /> Keep me signed in
        </label>
        {mailOn ? <Link href="/forgot-password">Forgot password?</Link> : <span className="auth-ask">Forgot password? Ask an admin</span>}
      </div>
      <div className="auth-slot-note">{state.error && !staleError ? <AuthNotice tone="bad" title={state.error} /> : null}</div>
      <Button type="submit" variant="primary" disabled={pending}>
        Sign in
      </Button>
    </form>
  );
}
