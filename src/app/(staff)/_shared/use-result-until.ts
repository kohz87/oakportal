"use client";

import { useState } from "react";

// The result of a press for as long as what it was about stays the same (stamp); null from the moment that changes, so that no message outlives what it says.
export function useResultUntil<T>(result: T, stamp: string): T | null {
  const [seen, setSeen] = useState<{ result: T; stamp: string | null }>({ result, stamp });
  if (seen.result !== result) {
    setSeen({ result, stamp });
    return result;
  }
  if (seen.stamp === stamp) return result;
  if (seen.stamp !== null) setSeen({ result, stamp: null });
  return null;
}
