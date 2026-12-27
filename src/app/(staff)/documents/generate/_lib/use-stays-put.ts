import { useCallback, useEffect, useRef, type RefObject } from "react";

const CONTROLS = "a[href],button,input,select,textarea,summary,[contenteditable=true]";

// Whether the page must stay where it is, so that no jump to below hides what somebody uses: they have pressed, typed or scrolled since this was shown, or a control above it has the focus.
export function useStaysPut(below: RefObject<HTMLElement | null>): () => boolean {
  const isUsed = useRef(false);
  useEffect(() => {
    // A key still held down from the step before is not a new press.
    const used = (event: Event) => {
      if (!(event instanceof KeyboardEvent && event.repeat)) isUsed.current = true;
    };
    const kinds = ["pointerdown", "keydown", "wheel"] as const;
    for (const kind of kinds) window.addEventListener(kind, used, { capture: true, passive: true });
    return () => {
      for (const kind of kinds) window.removeEventListener(kind, used, { capture: true });
    };
  }, []);
  return useCallback(() => {
    const active = document.activeElement;
    const isAbove = active !== null && below.current !== null && active.matches(CONTROLS) && (below.current.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
    return isUsed.current || isAbove;
  }, [below]);
}
