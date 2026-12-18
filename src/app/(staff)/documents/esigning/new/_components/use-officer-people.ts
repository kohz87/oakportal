"use client";

import { useEffect, useRef, useState } from "react";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

// The company's people for step 2: the officers on record, one row a person, with the email from their linked contact. Late answers are ignored.
export function useOfficerPeople(companyId: string | null): { people: SignerSource[]; status: "loading" | "done" | "failed"; reload: () => void } {
  const [people, setPeople] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">(companyId === null ? "done" : "loading");
  // Counts the reloads after a contact changed; a reload keeps the list on screen until the answer arrives.
  const [reloads, setReloads] = useState(0);
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (companyId === null) {
      setPeople([]);
      setStatus("done");
      return;
    }
    let cancelled = false;
    if (shown.current !== companyId) setStatus("loading");
    loadSignerSourcesAction({ companyId, query: "" })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setPeople(result.officers);
          shown.current = companyId;
        }
        setStatus(result.ok ? "done" : "failed");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, reloads]);
  return { people, status, reload: () => setReloads((count) => count + 1) };
}
