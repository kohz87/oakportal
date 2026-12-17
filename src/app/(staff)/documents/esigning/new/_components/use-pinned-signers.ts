"use client";

import { useEffect, useRef, useState } from "react";
import type { SignerSource } from "../_lib/signer-source-types";
import { listPinnedSignersAction } from "../actions/list-pinned-signers-action";
import { pinSignerAction } from "../actions/pin-signer-action";
import { unpinSignerAction } from "../actions/unpin-signer-action";

const SAVE_FAILED = "The pin could not be saved. Try again.";

// The workspace's pinned quick signers. Loads on mount when enabled; a pin or unpin reloads the list in place, so the card and the buttons do
// not blink or lose focus. A second press while one is saving is ignored.
export function usePinnedSigners(enabled: boolean): {
  pinned: SignerSource[];
  status: "loading" | "done" | "failed";
  busyId: string | null;
  error: string | null;
  /** The contact whose pin or unpin was refused. */
  errorId: string | null;
  isPinned: (contactId: string) => boolean;
  toggle: (contactId: string) => Promise<void>;
  /** Loads the list again after it could not be loaded. */
  retry: () => void;
} {
  const [pinned, setPinned] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">(enabled ? "loading" : "done");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);
  const busy = useRef(false);
  const load = () =>
    listPinnedSignersAction()
      .then((result) => {
        if (result.ok) setPinned(result.pinned);
        setStatus(result.ok ? "done" : "failed");
      })
      .catch(() => setStatus("failed"));
  useEffect(() => {
    if (enabled) void load();
    // Loaded once; a change is followed by its own reload.
  }, [enabled]);
  const isPinned = (contactId: string) => pinned.some((person) => person.contactId === contactId);
  async function toggle(contactId: string) {
    if (busy.current) return;
    busy.current = true;
    setBusyId(contactId);
    setError(null);
    setErrorId(contactId);
    try {
      const result = isPinned(contactId) ? await unpinSignerAction(contactId) : await pinSignerAction(contactId);
      if (result.ok) await load();
      else setError(result.error);
    } catch {
      setError(SAVE_FAILED);
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }
  const retry = () => {
    setStatus("loading");
    void load();
  };
  return { pinned, status, busyId, error, errorId, isPinned, toggle, retry };
}
