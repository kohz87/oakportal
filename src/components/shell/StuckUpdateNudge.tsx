"use client";

import { useEffect, useReducer } from "react";
import { startRenderNudge } from "./start-render-nudge";

// Works round a stall in the React that Next ships: when part of a server reply arrives while React is rendering it, the wake-up is
// lost and the screen stays on "Creating…" or "Archiving…" until something else changes. Any ordinary state update makes React try
// the waiting update again, so this draws nothing and updates itself twice a second while the tab is visible. Remove it
// once a Next upgrade fixes the stall (measure first: create and archive an item many times without it).
// Upstream cause: React drops a ping for a suspended transition.
export function StuckUpdateNudge() {
  const [, render] = useReducer((count: number) => count + 1, 0);
  useEffect(() => startRenderNudge(render, document), []);
  return null;
}
