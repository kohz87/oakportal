"use client";

import { useEffect, useRef, useState } from "react";
import { startSignNowAction } from "../actions/start-sign-now-action";

type Mode = "auto" | "hand";

// Opens the signing page for one mode in a NEW browser tab. The address does not exist until the server answers, and a tab opened after an
// await is blocked as a popup, so a blank tab is opened inside the click and sent to the address when it arrives. If the browser still
// blocks it, the signing page opens in this tab instead, so the sender is never stuck. A ref stops a second press while the first is in
// flight. onOpened runs once the new tab has been sent to the address. The address is never shown or logged.
export function useSignNow(
  envelopeId: string,
  onOpened?: () => void,
): {
  opening: Mode | null;
  error: string | null;
  start: (mode: Mode) => Promise<void>;
} {
  const [opening, setOpening] = useState<Mode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    const release = () => {
      busy.current = false;
      setOpening(null);
    };
    window.addEventListener("pageshow", release);
    return () => window.removeEventListener("pageshow", release);
  }, []);
  const start = async (mode: Mode) => {
    if (busy.current) return;
    busy.current = true;
    setOpening(mode);
    setError(null);
    // Still inside the click: nothing is awaited before this line.
    const tab = window.open("", "_blank");
    try {
      if (tab) {
        tab.opener = null;
        tab.document.body.textContent = "Opening the signing page…";
      }
    } catch {
      // A tab that cannot be written to still gets the address below; the placeholder line is only a courtesy.
    }
    try {
      const result = await startSignNowAction({ envelopeId, mode });
      if (result.ok) {
        if (tab) {
          tab.location.replace(result.url);
          busy.current = false;
          setOpening(null);
          onOpened?.();
        } else {
          window.location.assign(result.url);
        }
        return;
      }
      tab?.close();
      setError(result.error);
    } catch {
      tab?.close();
      setError("We could not open the signing page. Try again.");
    }
    busy.current = false;
    setOpening(null);
  };
  return { opening, error, start };
}
