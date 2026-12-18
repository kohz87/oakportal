"use client";

import { useEffect, useRef, useState } from "react";
import type { SignerSource } from "../_lib/signer-source-types";
import { listPinnedSignersAction } from "../actions/list-pinned-signers-action";
import { pinSignerAction } from "../actions/pin-signer-action";
import { unpinSignerAction } from "../actions/unpin-signer-action";

const SAVE_FAILED = "The pin could not be saved. Try again.";

// The workspace's pinned quick signers, with their emails for the company. Loads when enabled and when the company changes; a pin or unpin reloads the list in place, so the card and the buttons do
// not blink or lose focus. A second press while one is saving is ignored.
export function usePinnedSigners(
  enabled: boolean,
  companyId: string | null = null,
): {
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
  /** Loads the list again in place, after a contact changed. */
  reload: () => void;
} {
  const [pinned, setPinned] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">(enabled ? "loading" : "done");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);
  const busy = useRef(false);
  // Only the answer for the company now chosen is taken.
  const latest = useRef(companyId);
  latest.current = companyId;
  const load = () =>
    listPinnedSignersAction(companyId)
      .then((result) => {
        if (latest.current !== companyId) return;
        if (result.ok) setPinned(result.pinned);
        setStatus(result.ok ? "done" : "failed");
      })
      .catch(() => {
        if (latest.current === companyId) setStatus("failed");
      });
  useEffect(() => {
    if (enabled) void load();
    // Loaded per company, for its emails; a pin change is followed by its own reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, companyId]);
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
  return { pinned, status, busyId, error, errorId, isPinned, toggle, retry, reload: () => void (enabled && load()) };
}
