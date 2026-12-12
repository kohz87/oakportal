"use client";

import { useEffect, useRef, type RefObject } from "react";
import { fieldKeyAction } from "../_lib/field-key-action";

// Elements with keys of their own: the Ask Score window, menus, lists, popovers and dialogs.
const OWN_KEYS = ".spanel, dialog, [role='dialog'], [role='menu'], [role='menuitem'], [role='group'], [role='listbox'], [role='combobox'], .pop, .menu-pop";

export interface FieldKeysInput {
  // The step's own element: keys count when they land inside it, or on the page body.
  rootRef: RefObject<HTMLElement | null>;
  selected: boolean;
  armed: boolean;
  fullScreen: boolean;
  onDelete: () => void;
  onDeselect: () => void;
  onDisarm: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  // Moves the selected field without saving; onNudgeEnd saves once, when the arrow key is let go.
  onNudge: (dx: number, dy: number) => void;
  onNudgeEnd: () => void;
}

// The keys of step 3 (see fieldKeyAction). One listener for the whole time the step is open; it reads the newest handlers
// from a ref.
export function useFieldKeys(input: FieldKeysInput): void {
  const latest = useRef(input);
  useEffect(() => {
    latest.current = input;
  });
  useEffect(() => {
    let nudging = false;
    const endNudge = () => {
      if (!nudging) return;
      nudging = false;
      latest.current.onNudgeEnd();
    };
    const onKey = (event: KeyboardEvent) => {
      const { rootRef, selected, armed, fullScreen } = latest.current;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const onBody = target === null || target === document.body || target === document.documentElement;
      const inside = !onBody && (rootRef.current?.contains(target) === true || (fullScreen && target.closest(".fs-wrap") !== null));
      const action = fieldKeyAction({
        key: event.key,
        zone: onBody ? "body" : inside ? "inside" : "outside",
        onPage: !onBody && target.closest(".fpage") !== null,
        editable: target !== null && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)),
        blocked: target?.closest(OWN_KEYS) != null,
        defaultPrevented: event.defaultPrevented,
        command: event.ctrlKey || event.metaKey,
        shift: event.shiftKey,
        alt: event.altKey || event.isComposing,
        fullScreen,
        selected,
        armed,
      });
      if (action === null) return;
      // Ctrl+D is the browser's bookmark key, and the arrows would scroll the page.
      event.preventDefault();
      if (typeof action === "object") {
        nudging = true;
        latest.current.onNudge(...action.nudge);
        return;
      }
      endNudge();
      const run = {
        delete: latest.current.onDelete,
        deselect: latest.current.onDeselect,
        disarm: latest.current.onDisarm,
        undo: latest.current.onUndo,
        redo: latest.current.onRedo,
        duplicate: latest.current.onDuplicate,
      }[action];
      run();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key.startsWith("Arrow")) endNudge();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", endNudge);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", endNudge);
      endNudge();
    };
  }, []);
}
