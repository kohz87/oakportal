"use client";

import { useEffect, useState } from "react";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

const WAIT_MS = 250;

// Searches Contacts for a typed name or email. Nothing is searched until two characters are typed; typing waits a moment, then searches.
// With a company, a contact's email tied to it comes first. Status is "loading" while a list is on its way and "failed" with a sentence in problem when the search could not be made.
export function useContactSearch(query: string, companyId: string | null = null): { contacts: SignerSource[]; status: "idle" | "loading" | "done" | "failed"; problem: string } {
  const [contacts, setContacts] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "failed">("idle");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setContacts([]);
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    const timer = setTimeout(() => {
      loadSignerSourcesAction({ companyId: null, query: term, ...(companyId ? { forCompanyId: companyId } : {}) })
        .then((result) => {
          if (cancelled) return;
          if (result.ok) {
            setContacts(result.contacts);
            setStatus("done");
          } else {
            setProblem(result.error);
            setStatus("failed");
          }
        })
        .catch(() => {
          if (cancelled) return;
          setProblem("The contacts could not be loaded. Try again.");
          setStatus("failed");
        });
    }, WAIT_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, companyId]);
  return { contacts, status, problem };
}
