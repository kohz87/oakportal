"use client";

import { useCallback, useSyncExternalStore } from "react";

// How many times a signing tab was opened from this envelope's page, shared by every button on the page. The prompt dialog and the
// standing card are separate components, so what one opened must be known to the other (the card is still there after the dialog closes).
const opens = new Map<string, number>();
const listeners = new Set<() => void>();

export function useSignNowOpens(envelopeId: string): { opens: number; record: () => void; clear: () => void } {
  const count = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => opens.get(envelopeId) ?? 0,
    () => 0,
  );
  const record = useCallback(() => {
    opens.set(envelopeId, (opens.get(envelopeId) ?? 0) + 1);
    for (const listener of listeners) listener();
  }, [envelopeId]);
  const clear = useCallback(() => {
    if (!opens.has(envelopeId)) return;
    opens.delete(envelopeId);
    for (const listener of listeners) listener();
  }, [envelopeId]);
  return { opens: count, record, clear };
}
