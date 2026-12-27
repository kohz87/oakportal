import { useEffect, useState } from "react";
import type { DocumentState } from "../../generate/_lib/document-state";
import { loadDraftStatesAction } from "../actions/load-draft-states-action";
import { STATES_AT_ONCE } from "./states-at-once";

const READING: DocumentState = { kind: "reading", word: "Checking…", count: 0 };
const FAILED: DocumentState = { kind: "failed", word: "Could not be read", count: 0 };

// How each document of an unfinished batch stands, a few companies at a time from the top. Null for one the batch would leave out when it is gone on with.
export function useDraftStates(draftId: string, companyIds: readonly string[]): (companyId: string, templateId: string) => DocumentState | null {
  const [known, setKnown] = useState<Record<string, Record<string, DocumentState> | "failed">>({});
  const all = companyIds.join(" ");
  useEffect(() => {
    let isCurrent = true;
    void (async () => {
      const ids = all.split(" ").filter(Boolean);
      for (let at = 0; at < ids.length && isCurrent; at += STATES_AT_ONCE) {
        const some = ids.slice(at, at + STATES_AT_ONCE);
        const result = await loadDraftStatesAction({ draftId, companyIds: some }).catch(() => null);
        if (isCurrent) setKnown((before) => ({ ...before, ...Object.fromEntries(some.map((id) => [id, result?.ok ? (result.states[id] ?? {}) : "failed"])) }));
      }
    })();
    return () => {
      isCurrent = false;
    };
  }, [draftId, all]);
  return (companyId, templateId) => {
    const states = known[companyId];
    return states === undefined ? READING : states === "failed" ? FAILED : (states[templateId] ?? null);
  };
}
