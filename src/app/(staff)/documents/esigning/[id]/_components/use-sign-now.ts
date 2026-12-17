"use client";

import { useEffect, useRef, useState } from "react";
import { startSignNowAction } from "../actions/start-sign-now-action";

// Opens the signing page for one mode. A ref stops a second press while the first is in flight. On success the browser goes to the
// signing page and the button stays busy until then; Back (pageshow) releases it again.
export function useSignNow(envelopeId: string): { opening: "auto" | "hand" | null; error: string | null; start: (mode: "auto" | "hand") => Promise<void> } {
  const [opening, setOpening] = useState<"auto" | "hand" | null>(null);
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
  const start = async (mode: "auto" | "hand") => {
    if (busy.current) return;
    busy.current = true;
    setOpening(mode);
    setError(null);
    try {
      const result = await startSignNowAction({ envelopeId, mode });
      if (result.ok) {
        window.location.assign(result.url);
        return;
      }
      setError(result.error);
    } catch {
      setError("We could not open the signing page. Try again.");
    }
    busy.current = false;
    setOpening(null);
  };
  return { opening, error, start };
}
