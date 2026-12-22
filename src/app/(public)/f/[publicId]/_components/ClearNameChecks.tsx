"use client";

import { useEffect } from "react";
import { nameCheckMemoryPrefix } from "./name-check-memory-prefix";

// Once a response is sent, the names this tab remembered for the form are removed: the next person at this computer has no use for them.
export function ClearNameChecks({ publicId }: { publicId: string }) {
  useEffect(() => {
    const prefix = nameCheckMemoryPrefix("/f/" + encodeURIComponent(publicId) + "/name-check");
    try {
      // The keys are all read first: removing while counting through them would skip some.
      const keys = Array.from({ length: sessionStorage.length }, (_, at) => sessionStorage.key(at));
      for (const key of keys) if (key?.startsWith(prefix)) sessionStorage.removeItem(key);
    } catch {
      // Storage switched off: nothing was remembered.
    }
  }, [publicId]);
  return null;
}
