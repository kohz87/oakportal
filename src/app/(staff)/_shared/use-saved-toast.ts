"use client";

import { useContext, useEffect, useRef, type RefObject } from "react";
import { FORM_SAVED_EVENT } from "@/components/ui/form-saved-event";
import { ToastContext } from "@/components/ui/ToastContext";
import type { FormStateLike } from "./form-state-like";
import { isFreshSave } from "./is-fresh-save";

// The one "it worked" message: when a save made on this page turns out ok, a toast says what was done ("Task saved",
// "Shareholder added"), and the form tells the dialog or page around it that nothing is unsaved any more (FORM_SAVED_EVENT, sent
// on formRef when given). The result the form started with never counts. Use it next to useActionState; useKeptForm does both itself.
// Without a toast provider (a test) it stays quiet.
export function useSavedToast(state: FormStateLike, message: string | undefined, formRef?: RefObject<HTMLFormElement | null>): void {
  const api = useContext(ToastContext);
  const first = useRef(state);
  useEffect(() => {
    if (!isFreshSave(first.current, state)) return;
    formRef?.current?.dispatchEvent(new Event(FORM_SAVED_EVENT, { bubbles: true }));
    if (message) api?.toast(message);
  }, [state, message, api, formRef]);
}
