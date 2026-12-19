"use client";

import { useEffect, useRef } from "react";

// While active, refreshes the page each time the browser tab comes back to the front, so a signer who finished in another tab sees the
// new status however many times they looked back first. Stops listening when the flag goes false or the component unmounts. The latest refresh function is
// kept in a ref, so a caller that passes a new function on every render does not add the listener again.
export function useRefreshOnReturn(active: boolean, refresh: () => void): void {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    if (!active) return;
    const onChange = () => {
      if (document.visibilityState !== "visible") return;
      latest.current();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [active]);
}
