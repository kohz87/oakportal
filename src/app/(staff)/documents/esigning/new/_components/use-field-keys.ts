"use client";

import { useEffect, useRef, type RefObject } from "react";
import { fieldKeyAction } from "../_lib/field-key-action";

// Elements with keys of their own: the Ask Score window, menus, lists, popovers and dialogs.
const OWN_KEYS = ".spanel, dialog, [role='dialog'], [role='menu'], [role='menuitem'], [role='group'], [role='listbox'], [role='combobox'], .pop, .menu-pop";

export interface FieldKeysInput {
  // The step's own element: keys count when they land inside it, or on the page body.
  rootRef: RefObject<HTMLElement | null>;
  selected: boolean;
  fullScreen: boolean;
  onDelete: () => void;
  onDeselect: () => void;
}

// While a field is selected: Delete or Backspace removes it and Escape lets go of it. One listener for the whole time the
// step is open; it reads the newest handlers from a ref.
export function useFieldKeys(input: FieldKeysInput): void {
  const latest = useRef(input);
  useEffect(() => {
    latest.current = input;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { rootRef, selected, fullScreen, onDelete, onDeselect } = latest.current;
      if (!selected) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const onBody = target === null || target === document.body || target === document.documentElement;
      const inside = !onBody && (rootRef.current?.contains(target) === true || (fullScreen && target.closest(".fs-wrap") !== null));
      const action = fieldKeyAction({
        key: event.key,
        zone: onBody ? "body" : inside ? "inside" : "outside",
        editable: target !== null && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)),
        blocked: target?.closest(OWN_KEYS) != null,
        defaultPrevented: event.defaultPrevented,
        modified: event.ctrlKey || event.metaKey || event.altKey || event.isComposing,
        fullScreen,
      });
      if (action === "delete") {
        event.preventDefault();
        onDelete();
      } else if (action === "deselect") {
        onDeselect();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
