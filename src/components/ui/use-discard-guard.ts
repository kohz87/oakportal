"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { isLeaveLabel } from "./is-leave-label";
import { shouldAskBeforeClosing } from "./should-ask-before-closing";
import { watchTyped } from "./watch-typed";

// Shared by Dialog and Drawer: Escape, the X, a click outside and the Cancel or Close button in the button row all ask
// "Discard what you typed?" when something was typed. A finished save closes without asking. The memory starts clean each time the
// panel opens and is cleared only when a save works (see watchTyped).
export function useDiscardGuard(panelRef: RefObject<HTMLElement | null>, open: boolean, onClose: () => void, enabled: boolean) {
  const memory = useRef({ typed: false });
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !enabled || !panel) return;
    const mine = memory.current;
    const stopWatching = watchTyped(panel, mine);
    const onLeaveClick = (event: MouseEvent) => {
      if (!memory.current.typed || !(event.target instanceof Element)) return;
      const button = event.target.closest("button");
      if (!button || button.type === "submit" || button.closest("[role=dialog]") !== panel || !button.closest(".acts")) return;
      if (!isLeaveLabel(button.textContent ?? "")) return;
      event.preventDefault();
      event.stopPropagation();
      setAsking(true);
    };
    panel.addEventListener("click", onLeaveClick, true);
    return () => {
      stopWatching();
      panel.removeEventListener("click", onLeaveClick, true);
      mine.typed = false;
      setAsking(false);
    };
  }, [panelRef, open, enabled]);

  const requestClose = useCallback(() => {
    if (shouldAskBeforeClosing(enabled, memory.current.typed)) setAsking(true);
    else onClose();
  }, [enabled, onClose]);
  const keepEditing = useCallback(() => setAsking(false), []);
  const discard = useCallback(() => {
    memory.current.typed = false;
    setAsking(false);
    onClose();
  }, [onClose]);
  return { asking: open && asking, requestClose, keepEditing, discard };
}
