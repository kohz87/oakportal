"use client";

import { useEffect, useState } from "react";
import { Card, SearchField } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";
import { SignerPersonRow } from "./SignerPersonRow";

export interface ContactSearchCardProps {
  isAdded: (source: SignerSource) => boolean;
  whyNot: (source: SignerSource) => string | null;
  /** Adds a person; a returned sentence says why they were not added. */
  onAdd: (source: SignerSource) => string | void;
  onPending: (key: string, pending: boolean) => void;
}

const WAIT_MS = 250;

// Searches Contacts. Name, email and address are filled in from the contact record when added. Before anything is typed the first
// few contacts are listed; typing waits a moment, then searches. A loading line shows while a list is on its way, "No contacts yet."
// only after the server answered with none, and a failure says so.
export function ContactSearchCard({ isAdded, whyNot, onAdd, onPending }: ContactSearchCardProps) {
  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState<SignerSource[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">("loading");
  const [searched, setSearched] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const term = query.trim();
    const browsing = term.length < 2;
    let cancelled = false;
    setStatus("loading");
    const timer = setTimeout(
      () => {
        loadSignerSourcesAction({ companyId: null, query: browsing ? "" : term, browse: browsing })
          .then((result) => {
            if (cancelled) return;
            if (result.ok) {
              setContacts(result.contacts);
              setSearched(!browsing);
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
      },
      browsing && term === "" ? 0 : WAIT_MS,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);
  return (
    <Card title="Anyone in Contacts" subtitle="Name, email and address are filled in from the contact record">
      <SearchField placeholder="Search contacts by name or email" value={query} onChange={setQuery} />
      {status === "loading" ? <p className="foot-note" role="status">Loading contacts…</p> : null}
      {status === "failed" ? <p className="form-error" role="alert">{problem}</p> : null}
      {status === "done" && contacts.length > 0 ? (
        <div className="list">
          {contacts.map((contact) => (
            <SignerPersonRow
              key={contact.key}
              person={contact}
              showRole={false}
              added={isAdded(contact)}
              whyNot={whyNot}
              onAdd={onAdd}
              onPending={(pending) => onPending("person:" + contact.key, pending)}
            />
          ))}
        </div>
      ) : null}
      {status === "done" && contacts.length === 0 ? <p className="foot-note">{searched ? "No contact matches." : "No contacts yet."}</p> : null}
    </Card>
  );
}
