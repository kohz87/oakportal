"use client";

import { useSyncExternalStore } from "react";

// Whether the browser says it is online. The server render assumes online, so the first paint never shows a false alarm.
export function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("online", onChange);
      window.addEventListener("offline", onChange);
      return () => {
        window.removeEventListener("online", onChange);
        window.removeEventListener("offline", onChange);
      };
    },
    () => navigator.onLine !== false,
    () => true,
  );
}
