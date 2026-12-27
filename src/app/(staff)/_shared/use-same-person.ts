"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SamePersonQuestion } from "@/lib/contacts/same-person/same-person-questions";
import type { SamePersonJoined } from "@/server/companies/same-person/join-same-person";
import type { JoinedPerson } from "@/server/companies/same-person/list-people-joined";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { joinSamePersonAction } from "./actions/join-same-person-action";
import { loadSamePersonAction } from "./actions/load-same-person-action";
import { undoSamePersonAction } from "./actions/undo-same-person-action";

const LOST = "Oakportal could not be reached. Check your connection and try again.";

export type SamePersonState = {
  known: SamePerson | null;
  /** The ones answered on this screen, the newest first: they can be undone here. */
  done: readonly SamePersonJoined[];
  busy: boolean;
  error: string | null;
  join: (question: SamePersonQuestion) => Promise<void>;
  /** Somebody to be taken apart who signs draft envelopes: the page names them and asks first. */
  asking: JoinedPerson | null;
  cancelUndo: () => void;
  undo: (joinId: string, isSure?: boolean) => Promise<void>;
};

// The questions "Same person?" of a company on one screen: read when it opens (or given with the page) and again after each answer. A screen that can't read them asks nothing, for nobody has to answer. onJoined and onUndone: the screen reads its people again.
export function useSamePerson(companyId: string | null, on: { initial?: SamePerson; onJoined?: (joined: SamePersonJoined) => void; onUndone?: (joinId: string) => void } = {}): SamePersonState {
  const [known, setKnown] = useState<SamePerson | null>(on.initial ?? null);
  const [done, setDone] = useState<readonly SamePersonJoined[]>([]);
  const [asking, setAsking] = useState<JoinedPerson | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const working = useRef(false);
  const shown = useRef(companyId);
  const read = useCallback(async () => {
    const result = companyId ? await loadSamePersonAction({ companyId }).catch(() => null) : null;
    if (shown.current === companyId) setKnown(result?.ok ? result.known : null);
    return result?.ok ? result.known : null;
  }, [companyId]);
  const isGiven = on.initial !== undefined;
  useEffect(() => {
    if (shown.current !== companyId) {
      shown.current = companyId;
      setKnown(null);
      setDone([]);
      setAsking(null);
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
    busy,
    error,
    join: (question) =>
      answer(() => joinSamePersonAction({ companyId: companyId!, keys: question.keys }), (result) => {
        if (!result.ok) return;
        setDone((all) => [result.joined, ...all]);
        on.onJoined?.(result.joined);
      }),
    asking,
    cancelUndo: () => setAsking(null),
    undo: async (joinId, isSure = false) => {
      const joined = isSure || working.current ? undefined : (await read())?.joined.find((one) => one.joinId === joinId);
      if (joined && joined.drafts.length > 0) return setAsking(joined);
      setAsking(null);
      await answer(() => undoSamePersonAction({ companyId: companyId!, joinId }), () => {
        setDone((all) => all.filter((one) => one.joinId !== joinId));
        on.onUndone?.(joinId);
      });
    },
  };
}