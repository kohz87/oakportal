"use client";

import { useEffect, useRef } from "react";

// Warns before the page is left while answers are unsaved. The returned function is called just before an intended post
// (Finish or Decline), so that post does not raise the warning. pageshow turns the warning back on when the page returns.
export function useLeaveWarning(dirty: boolean): () => void {
  const leaving = useRef(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent): void {
      if (!dirtyRef.current || leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onPageShow(): void {
      leaving.current = false;
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return () => {
    leaving.current = true;
  };
}
