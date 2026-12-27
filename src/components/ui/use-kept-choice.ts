"use client";

import { useCallback, useSyncExternalStore } from "react";
import { keptChoices } from "./kept-choices";

// How somebody likes to see something, kept in this browser under key and the same in every component that asks for it. usual counts until something is chosen, on the server, and for a kept value that is no choice any more.
export function useKeptChoice<T extends string | number | boolean>(key: string, usual: T, isChoice: (value: unknown) => value is T): [T, (next: T) => void] {
  const kept = useSyncExternalStore(keptChoices.hear, () => keptChoices.read(key), () => null);
  const choose = useCallback((next: T) => keptChoices.keep(key, next), [key]);
  return [isChoice(kept) ? kept : usual, choose];
}
