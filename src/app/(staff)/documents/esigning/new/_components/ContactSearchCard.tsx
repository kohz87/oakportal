"use client";

import { useEffect, useState } from "react";
import { Button, Card, SearchField } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

export interface ContactSearchCardProps {
  isAdded: (source: SignerSource) => boolean;
  onAdd: (source: SignerSource) => void;
}

const WAIT_MS = 250;

// Searches Contacts. Name, email and address are filled in from the contact record when added. Before anything is typed the first
// few contacts are listed; typing waits a moment, then searches. A loading line shows while a list is on its way, "No contacts yet."
// only after the server answered with none, and a failure says so.
export function ContactSearchCard({ isAdded, onAdd }: ContactSearchCardProps) {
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
            <div key={contact.key} className="li">
              <span className="a">
                <b>{contact.name}</b>
                <span>{contact.email || "no email on file"}</span>
              </span>
              {isAdded(contact) ? (
                <Button size="sm" icon="check" disabled>
                  Added
                </Button>
              ) : (
                <Button size="sm" icon="plus" onClick={() => onAdd(contact)}>
                  Add as signer
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : null}
      {status === "done" && contacts.length === 0 ? <p className="foot-note">{searched ? "No contact matches." : "No contacts yet."}</p> : null}
    </Card>
  );
}
