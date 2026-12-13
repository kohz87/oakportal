"use client";

import { useEffect, useRef, useState } from "react";
import type { DraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { answersToSaved } from "../_lib/answers-to-saved";
import { changedKeys } from "../_lib/changed-keys";
import { initialAnswers } from "../_lib/initial-answers";
import { restoreAnswers } from "../_lib/restore-answers";
import { savedAnswersKey } from "../_lib/saved-answers-key";
import { withDraftAnswers } from "../_lib/with-draft-answers";
import type { SignDocument, SignatureKind, SigningAnswers } from "../_lib/signing-model";

// The one client store for the signer's answers across every document. The form's hidden inputs are rendered from it, so an
// answer given on any document reaches the post. It starts from the server's saved draft; this tab's session storage holds a
// copy too, which is put back after a refusal when it is at least as new as the draft.
export function useSigningAnswers(token: string, documents: SignDocument[], frozen: boolean, draft?: DraftAnswers | null) {
  const [saved] = useState(() => withDraftAnswers(initialAnswers(documents), draft));
  const [serverRevision] = useState(() => draft?.revision ?? 0);
  const [answers, setAnswers] = useState<SigningAnswers>(saved);
  const [ready, setReady] = useState(false);
  const ref = useRef<SigningAnswers>(saved);
  const revision = useRef(serverRevision);
  const confirmed = useRef<SigningAnswers>(saved);
  const doubtful = useRef<string[]>([]);
  const [restoredRevision, setRestoredRevision] = useState(serverRevision);
  const restored = useRef(false);
  const key = savedAnswersKey(token);

  // Nothing is written until this has run, so an empty first render never overwrites what was saved.
  useEffect(() => {
    if (frozen) return;
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(key);
    } catch {
      raw = null;
    }
    const next = restoreAnswers(raw, saved, serverRevision);
    ref.current = next.answers;
    revision.current = next.revision;
    setRestoredRevision(next.revision);
    setAnswers(next.answers);
    restored.current = true;
    setReady(true);
  }, [frozen, saved, serverRevision, key]);

  // Writes the current answers to this tab's storage. A failure (storage full or blocked) is ignored: the answers stay on the page.
  function remember(): void {
    if (frozen || !restored.current) return;
    try {
      const changed = [...new Set([...changedKeys(ref.current, confirmed.current), ...doubtful.current])];
      sessionStorage.setItem(key, JSON.stringify(answersToSaved(ref.current, revision.current, changed)));
    } catch {
      // Storage is unavailable; nothing else to do.
    }
  }

  function update(next: SigningAnswers): void {
    ref.current = next;
    setAnswers(next);
    remember();
  }

  function setField(id: string, value: string): void {
    update({ ...ref.current, fields: { ...ref.current.fields, [id]: value } });
  }

  function setImage(kind: SignatureKind, dataUrl: string): void {
    update(kind === "signature" ? { ...ref.current, signature: dataUrl } : { ...ref.current, initials: dataUrl });
  }

  // Notes the revision a save was sent with, so this copy stays at least as new as what the server takes from it, and what
  // the server has confirmed or may not hold, so the copy says what is still this tab's own.
  function noteSave(next: number, stored: SigningAnswers, unsure: string[] = []): void {
    revision.current = next;
    confirmed.current = stored;
    doubtful.current = unsure;
    remember();
  }

  return { answers, saved, ready, revision: restoredRevision, setField, setImage, noteSave, remember };
}
