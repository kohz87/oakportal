"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { claimSubmit } from "./claim-submit";
import { focusFirstInvalid } from "./focus-first-invalid";
import type { FormStateLike } from "./form-state-like";
import { markBadInput } from "./mark-bad-input";
import { useSavedToast } from "./use-saved-toast";

// The one shared way a staff form submits. It keeps everything the person typed after a failed save, shows no browser
// pop-ups, and moves focus to the first field with an error.
//  - The form is sent by hand (preventDefault, then the action with the form's data). React only clears a form on its own
//    when the form's action prop is a function, so a failed save leaves every input, tick box, choice and repeated row as typed.
//  - noValidate turns off the browser's own messages; the server checks every field and the messages show in the page.
//  - Before the page is ready (hydrated) the submit button is blocked, and the form is a POST, so an early submit can
//    never put what was typed (an ID number, an address) in the address bar.
//  - A second submit while one is on its way is ignored.
//  - A number box holding text is sent as "not a number" (not as blank), so the server can say so beside the field.
//  - A form that stays open after a save is cleared once the save has worked.
// Spread formProps onto the <form> and give the submit button disabled={blocked}. The action must still say which fields
// failed (fieldErrors) and render each message inside its Field, so focus can find it.
//  - saved is the toast shown when the save works ("Account added"); a form that redirects uses setFlashMessage on the server instead.
export function useKeptForm<S extends FormStateLike>(action: (previous: S, formData: FormData) => Promise<S>, initial: S, saved?: string) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action as (previous: Awaited<S>, formData: FormData) => Promise<S>, initial as Awaited<S>);
  const ref = useRef<HTMLFormElement>(null);
  useSavedToast(state, saved, ref);
  const saving = useRef(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!pending) saving.current = false;
  }, [state, pending]);
  useEffect(() => {
    if (!state) return;
    if (state.ok) ref.current?.reset();
    else focusFirstInvalid(ref.current);
  }, [state]);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!claimSubmit(saving)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(event.currentTarget, submitter);
    markBadInput(data, event.currentTarget.elements as unknown as Iterable<HTMLInputElement>);
    startTransition(() => dispatch(data));
  };
  return { state, pending, blocked: pending || !ready, formProps: { ref, method: "post" as const, noValidate: true, onSubmit } };
}
