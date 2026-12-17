"use client";

import { useEffect, useState } from "react";
import { patchLinkedOfficer } from "../_lib/patch-linked-officer";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

// The company's people for step 2: the officers on record, one row a person, with the email from their linked contact. Late answers are ignored.
export function useOfficerPeople(companyId: string | null): { people: SignerSource[]; status: "loading" | "done" | "failed"; patch: (added: SignerSource) => void } {
  const [people, setPeople] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">(companyId === null ? "done" : "loading");
  useEffect(() => {
    if (companyId === null) {
      setPeople([]);
      setStatus("done");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    loadSignerSourcesAction({ companyId, query: "" })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setPeople(result.officers);
        setStatus(result.ok ? "done" : "failed");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [companyId]);
  return { people, status, patch: (added) => setPeople((previous) => patchLinkedOfficer(previous, added)) };
}
