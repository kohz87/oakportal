"use client";

import { useEffect, useRef } from "react";

const FIRST_MS = 3000;
const LONGEST_MS = 60_000;

// Tries a save again that got no answer: as soon as the connection is back, and after a pause that doubles each time. lost: how many in a row got none; 0 when the last one did.
export function useSaveAgain(lost: number, save: () => void): void {
  const now = useRef(save);
  useEffect(() => {
    now.current = save;
  });
  useEffect(() => {
    if (lost === 0) return;
    const again = () => now.current();
    const timer = setTimeout(again, Math.min(LONGEST_MS, FIRST_MS * 2 ** (lost - 1)));
    window.addEventListener("online", again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", again);
    };
  }, [lost]);
}
