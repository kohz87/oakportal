"use client";

import { useRef, useState } from "react";
import { setAlwaysCcAction } from "../actions/set-always-cc-action";

export interface AlwaysCc {
  list: string[];
  /** The address being saved; the tick boxes are off while one is. */
  busy: string | null;
  error: string | null;
  /** Whether an address is on the list (letter case does not matter). */
  has(email: string): boolean;
  /** Puts the address on the list, or takes it off. */
  set(email: string, always: boolean): Promise<void>;
  /** Puts several addresses on the list (or takes them off) one after another; stops at the first refusal. */
  setMany(emails: string[], always: boolean): Promise<void>;
}

// The workspace's Always CC list, changed one person at a time. A tick made while a save runs does nothing, so two quick ticks cannot both go.
export function useAlwaysCc(initial: string[] = []): AlwaysCc {
  const [list, setList] = useState<string[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const has = (email: string) => list.some((item) => item.toLowerCase() === email.toLowerCase());

  async function set(email: string, always: boolean): Promise<void> {
    if (running.current) return;
    running.current = true;
    setBusy(email);
    setError(null);
    try {
      const result = await setAlwaysCcAction({ email, always });
      if (result.ok) setList(result.emails);
      else setError(Object.values(result.fieldErrors).flat()[0] ?? result.error);
    } catch {
      setError("The list could not be saved. Check your connection and try again.");
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  async function setMany(emails: string[], always: boolean): Promise<void> {
    if (running.current || emails.length === 0) return;
    running.current = true;
    setError(null);
    try {
      for (const email of emails) {
        setBusy(email);
        const result = await setAlwaysCcAction({ email, always });
        if (!result.ok) {
          setError(Object.values(result.fieldErrors).flat()[0] ?? result.error);
          return;
        }
        setList(result.emails);
      }
    } catch {
      setError("The list could not be saved. Check your connection and try again.");
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  return { list, busy, error, has, set, setMany };
}
