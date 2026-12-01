"use client";

import { useEffect, useState, type RefObject } from "react";
import { FORM_SAVED_EVENT } from "./form-saved-event";
import { markDirtyAfterEvent } from "./mark-dirty-after-event";
import { DIALOG_DIRTY_EVENT } from "./mark-dialog-dirty";

// True once something in the form has been changed by the person (typed, picked or ticked), and false again only once a save has
// worked (FORM_SAVED_EVENT). A field marked data-no-discard (a search box) never counts. Pair it with UnsavedChangesGuard.
export function useDirtyForm(formRef: RefObject<HTMLFormElement | null>): boolean {
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const changed = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-no-discard]") === null) markDirtyAfterEvent(() => setDirty(true));
    };
    const picked = () => setDirty(true);
    const saved = () => setDirty(false);
    form.addEventListener("input", changed);
    form.addEventListener("change", changed);
    form.addEventListener(DIALOG_DIRTY_EVENT, picked);
    form.addEventListener(FORM_SAVED_EVENT, saved);
    return () => {
      form.removeEventListener("input", changed);
      form.removeEventListener("change", changed);
      form.removeEventListener(DIALOG_DIRTY_EVENT, picked);
      form.removeEventListener(FORM_SAVED_EVENT, saved);
    };
  }, [formRef]);
  return dirty;
}
