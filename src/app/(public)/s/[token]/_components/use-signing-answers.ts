"use client";

import { useEffect, useRef, useState } from "react";
import { answersFromSaved } from "../_lib/answers-from-saved";
import { answersToSaved } from "../_lib/answers-to-saved";
import { hasUnsignedAnswers } from "../_lib/has-unsigned-answers";
import { initialAnswers } from "../_lib/initial-answers";
import { savedAnswersKey } from "../_lib/saved-answers-key";
import type { SignDocument, SignatureKind, SigningAnswers } from "../_lib/signing-model";

// The one client store for the signer's answers across every document. The form's hidden inputs are rendered from it, so an
// answer given on any document reaches the post. Answers are kept in this tab's session storage, and put back after a refusal.
export function useSigningAnswers(token: string, documents: SignDocument[], frozen: boolean) {
  const [initial] = useState(() => initialAnswers(documents));
  const [answers, setAnswers] = useState<SigningAnswers>(initial);
  const ref = useRef<SigningAnswers>(initial);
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
    const next = answersFromSaved(raw, initial);
    ref.current = next;
    setAnswers(next);
    restored.current = true;
  }, [frozen, initial, key]);

  // Writes the current answers to this tab's storage. A failure (storage full or blocked) is ignored: the answers stay on the page.
  function remember(): void {
    if (frozen || !restored.current) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(answersToSaved(ref.current)));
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

  return {
    answers,
    setField,
    setImage,
    dirty: !frozen && hasUnsignedAnswers(answers, initial),
    remember,
  };
}
