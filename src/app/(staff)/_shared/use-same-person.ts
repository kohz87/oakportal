"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SamePersonQuestion } from "@/lib/contacts/same-person/same-person-questions";
import type { SamePersonJoined } from "@/server/companies/same-person/join-same-person";
import type { SamePersonParted } from "@/server/companies/same-person/undo-same-person";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { joinSamePersonAction } from "./actions/join-same-person-action";
import { loadSamePersonAction } from "./actions/load-same-person-action";
import { undoSamePersonAction } from "./actions/undo-same-person-action";

const LOST = "Oakportal could not be reached. Check your connection and try again.";

export type SamePersonState = {
  known: SamePerson | null;
  /** The ones answered on this screen, the newest first: they can be undone here. */
  done: readonly SamePersonJoined[];
  /** What the last Undo left to do in draft envelopes, but for the one on this screen; null when nothing. */
  parted: SamePersonParted | null;
  busy: boolean;
  error: string | null;
  join: (question: SamePersonQuestion) => Promise<void>;
  undo: (joinId: string) => Promise<void>;
};

// The questions "Same person?" of a company on one screen: read when it opens (or given with the page) and again after each answer. A screen that can't read them asks nothing, for nobody has to answer. onJoined and onUndone: the screen reads its people again. envelopeId: the envelope on this screen, whose signers it parts itself.
export function useSamePerson(companyId: string | null, on: { initial?: SamePerson; envelopeId?: string | null; onJoined?: (joined: SamePersonJoined) => void; onUndone?: (joinId: string) => void } = {}): SamePersonState {
  const [known, setKnown] = useState<SamePerson | null>(on.initial ?? null);
  const [done, setDone] = useState<readonly SamePersonJoined[]>([]);
  const [parted, setParted] = useState<SamePersonParted | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const working = useRef(false);
  const shown = useRef(companyId);
  const read = useCallback(async () => {
    const result = companyId ? await loadSamePersonAction({ companyId }).catch(() => null) : null;
    if (shown.current === companyId) setKnown(result?.ok ? result.known : null);
  }, [companyId]);
  const isGiven = on.initial !== undefined;
  useEffect(() => {
    if (shown.current !== companyId) {
      shown.current = companyId;
      setKnown(null);
      setDone([]);
      setParted(null);
      setError(null);
    }
    if (!isGiven) void read();
  }, [companyId, isGiven, read]);
  // One answer at a time; what comes back for a company that is not on screen any more is dropped.
  const answer = async <T extends { ok: boolean; error?: string }>(ask: () => Promise<T>, then: (result: T) => void) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError(null);
    setParted(null);
    const result = await ask().catch(() => null);
    if (shown.current === companyId) {
      if (result?.ok) then(result);
      else setError(result?.error ?? LOST);
      await read();
    }
    working.current = false;
    setBusy(false);
  };
  return {
    known,
    done,
    parted,
    busy,
    error,
    join: (question) =>
      answer(() => joinSamePersonAction({ companyId: companyId!, keys: question.keys }), (result) => {
        if (!result.ok) return;
        setDone((all) => [result.joined, ...all]);
        on.onJoined?.(result.joined);
      }),
    undo: (joinId) =>
      answer(() => undoSamePersonAction({ companyId: companyId!, joinId }), (result) => {
        if (!result.ok) return;
        const isHere = result.parted.drafts.some(({ id }) => id === on.envelopeId);
        const draftCount = result.parted.draftCount - Number(isHere);
        setParted(draftCount > 0 ? { ...result.parted, draftCount, drafts: result.parted.drafts.filter(({ id }) => id !== on.envelopeId) } : null);
        setDone((all) => all.filter((one) => one.joinId !== joinId));
        on.onUndone?.(joinId);
      }),
  };
}
