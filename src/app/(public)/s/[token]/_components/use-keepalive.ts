"use client";

import { useEffect } from "react";

const EVERY_MS = 5 * 60 * 1000;

// Keeps the signer's session alive while the page stays open, by a small POST every five minutes. Failures are ignored: the next
// action reports a lapsed session on its own.
export function useKeepalive(token: string, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const url = "/s/" + encodeURIComponent(token) + "/keepalive";
    const timer = setInterval(() => {
      fetch(url, { method: "POST", credentials: "same-origin" }).catch(() => undefined);
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [token, enabled]);
}
