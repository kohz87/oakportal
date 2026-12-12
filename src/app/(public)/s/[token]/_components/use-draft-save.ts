"use client";

import { useEffect, useRef, useState } from "react";
import { createSaveQueue, type SaveOutcome, type SaveQueue, type SaveStatusValue } from "../_lib/create-save-queue";
import { hasUnsignedAnswers } from "../_lib/has-unsigned-answers";
import { sendDraft } from "../_lib/send-draft";
import type { SigningAnswers } from "../_lib/signing-model";

export interface UseDraftSaveInput {
  token: string;
  answers: SigningAnswers;
  saved: SigningAnswers;
  /** The server draft's revision, or the restored copy's when that is higher. */
  revision: number;
  /** False until the saved draft is restored, and on a page that must not save (no sends then). */
  enabled: boolean;
  /** The staff preview: nothing is saved and nothing is unsaved. */
  preview?: boolean;
  /** Each new revision, with what the server has confirmed and what is in doubt, for this tab's copy. */
  onProgress(revision: number, saved: SigningAnswers, doubtful: string[]): void;
}

export interface DraftSave {
  status: SaveStatusValue;
  unsaved: boolean;
  flush(): Promise<SaveOutcome>;
  retry(): void;
  pause(): void;
  resume(): void;
}

// Saves the signer's answers as they change: after a short pause, at once for a picture. One queue for the page's life.
// A failed draft load keeps the page from saving, so it never overwrites a draft it could not read.
export function useDraftSave(input: UseDraftSaveInput): DraftSave {
  const [status, setStatus] = useState<SaveStatusValue>("idle");
  const [confirmed, setConfirmed] = useState<SigningAnswers>(input.saved);
  const [doubtful, setDoubtful] = useState<string[]>([]);
  const queueRef = useRef<SaveQueue | null>(null);
  const tokenRef = useRef(input.token);
  const onProgressRef = useRef(input.onProgress);
  const lastRef = useRef(input.answers);
  tokenRef.current = input.token;
  onProgressRef.current = input.onProgress;
  if (queueRef.current === null) {
    queueRef.current = createSaveQueue({
      revision: input.revision,
      saved: input.saved,
      delayMs: 1500,
      send: (body) => sendDraft(tokenRef.current, body),
      onState(state) {
        setStatus(state.status);
        setConfirmed(state.saved);
        setDoubtful(state.doubtful);
        onProgressRef.current(state.revision, state.saved, state.doubtful);
      },
    });
  }
  const queue = queueRef.current;

  useEffect(() => {
    if (!input.enabled) return;
    const previous = lastRef.current;
    lastRef.current = input.answers;
    const immediate = previous.signature !== input.answers.signature || previous.initials !== input.answers.initials;
    queue.atLeast(input.revision);
    queue.change(input.answers, immediate);
  }, [input.answers, input.enabled, input.revision, queue]);

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") void queue.flush();
    };
    const onOnline = () => void queue.flush();
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("online", onOnline);
    };
  }, [queue]);

  const unsaved = input.preview === true ? false : doubtful.length > 0 || hasUnsignedAnswers(input.answers, confirmed);
  return {
    status: input.enabled ? status : "idle",
    unsaved,
    // With no queue running (not enabled) the answer is what was last saved: nothing unsaved means done.
    flush: () => (input.enabled ? queue.flush() : Promise.resolve(unsaved ? "failed" : "saved")),
    retry: () => {
      if (input.enabled) void queue.flush();
    },
    pause: () => queue.pause(),
    resume: () => queue.resume(),
  };
}
