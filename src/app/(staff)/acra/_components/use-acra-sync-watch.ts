"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// How often the page is refreshed while a sync runs, and how long after a click it keeps looking for the sync to show as running.
const REFRESH_MS = 10_000;
const GRACE_MS = 30_000;

// Keeps the ACRA page fresh around a sync. While a sync runs (and for a short while after startWatching, before the page has seen it start)
// the page is refreshed every few seconds, and the refreshing stops when the sync is over. A hidden tab does not refresh.
export function useAcraSyncWatch(running: boolean): { watching: boolean; startWatching: () => void } {
  const router = useRouter();
  const [graceUntil, setGraceUntil] = useState(0);
  const watching = running || graceUntil > 0;

  useEffect(() => {
    if (!watching) return;
    const timer = setInterval(() => {
      if (!running && Date.now() > graceUntil) {
        setGraceUntil(0);
        return;
      }
      // Each refresh re-runs the page's search.
      if (typeof document === "undefined" || !document.hidden) router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [watching, running, graceUntil, router]);

  return { watching, startWatching: () => setGraceUntil(Date.now() + GRACE_MS) };
}
