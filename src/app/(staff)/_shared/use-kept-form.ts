"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { adjustClearedState } from "./adjust-cleared-state";
import { claimSubmit } from "./claim-submit";
import { focusFirstInvalid } from "./focus-first-invalid";
import type { FormStateLike } from "./form-state-like";
import { hideFieldErrors } from "./hide-field-errors";
import { markBadInput } from "./mark-bad-input";
import { showHiddenFieldErrors } from "./show-hidden-field-errors";
import { submitterHasOwnAction } from "./submitter-has-own-action";
import { useSavedToast } from "./use-saved-toast";
import { useTopAfterRedirect } from "./use-top-after-redirect";

const NO_KEYS: string[] = [];

// The one shared way a staff form submits. It keeps everything the person typed after a failed save, shows no browser
// pop-ups, and moves focus to the first field with an error.
//  - The form is sent by hand (preventDefault, then the action with the form's data). React only clears a form on its own
//    when the form's action prop is a function, so a failed save leaves every input, tick box, choice and repeated row as typed.
//  - noValidate turns off the browser's own messages; the server checks every field and the messages show in the page.
//  - Before the page is ready (hydrated) the submit button is blocked, and the form is a POST, so an early submit can
//    never put what was typed (an ID number, an address) in the address bar.
//  - A button with its own formAction is left alone: its action runs, and the form is not sent as well.
//  - A second submit while one is on its way is ignored.
//  - A number box holding text is sent as "not a number" (not as blank), so the server can say so beside the field.
//  - A form that stays open after a save is cleared once the save has worked.
//  - A field's server message goes as soon as the person types in it, and the "N fields need attention" count follows. Only a
//    message marked data-field-error="<key>" (FieldMessages, FieldError, FieldErrors and FieldErrorText do it when given the key)
//    is hidden, and exactly those keys are dropped from the returned state; focus and the saved toast still follow the result
//    the server sent.
//  - A page the action leads to with redirect() opens at its top.
// Spread formProps onto the <form> and give the submit button disabled={blocked}. The action must still say which fields
// failed (fieldErrors) and render each message inside its Field, so focus can find it.
//  - saved is the toast shown when the save works ("Account added"); a form that redirects uses setFlashMessage on the server instead.
export function useKeptForm<S extends FormStateLike>(action: (previous: S, formData: FormData) => Promise<S>, initial: S, saved?: string) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action as (previous: Awaited<S>, formData: FormData) => Promise<S>, initial as Awaited<S>);
  const ref = useRef<HTMLFormElement>(null);
  useSavedToast(state, saved, ref);
  useTopAfterRedirect(pending);
  const saving = useRef(false);
  const [clearedIn, setClearedIn] = useState<{ result: unknown; keys: string[] }>({ result: state, keys: [] });
  const cleared = clearedIn.result === state ? clearedIn.keys : NO_KEYS;
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!pending) saving.current = false;
  }, [state, pending]);
  useEffect(() => {
    if (!state) return;
    showHiddenFieldErrors(ref.current);
    if (state.ok) ref.current?.reset();
    else focusFirstInvalid(ref.current);
  }, [state]);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // A button with its own formAction (Remove logo) runs that action; this handler does not send the whole form over it.
    if (submitterHasOwnAction((event.nativeEvent as SubmitEvent).submitter)) return;
    event.preventDefault();
    if (!claimSubmit(saving)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(event.currentTarget, submitter);
    markBadInput(data, event.currentTarget.elements as unknown as Iterable<HTMLInputElement>);
    startTransition(() => dispatch(data));
  };
  const onInput = (event: FormEvent<HTMLFormElement>) => {
    if (!state || state.ok) return;
    const keys = hideFieldErrors(event.target);
    if (keys.length > 0) setClearedIn({ result: state, keys: [...new Set([...cleared, ...keys])] });
  };
  const shown = useMemo(() => adjustClearedState(state, cleared), [state, cleared]);
  return { state: shown, pending, blocked: pending || !ready, formProps: { ref, method: "post" as const, noValidate: true, onSubmit, onInput } };
}
