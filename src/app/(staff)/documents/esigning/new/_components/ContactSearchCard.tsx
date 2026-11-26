"use client";

import { useEffect, useState } from "react";
import { Button, Card, SearchBox } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { loadSignerSourcesAction } from "../actions/load-signer-sources-action";

export interface ContactSearchCardProps {
  isAdded: (source: SignerSource) => boolean;
  onAdd: (source: SignerSource) => void;
}

// Searches Contacts. Name, email and address are filled in from the contact record when added.
export function ContactSearchCard({ isAdded, onAdd }: ContactSearchCardProps) {
  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState<SignerSource[]>([]);
  const [searched, setSearched] = useState(false);
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setContacts([]);
      setSearched(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      loadSignerSourcesAction({ companyId: null, query: term }).then((result) => {
        if (cancelled) return;
        setSearched(true);
        if (result.ok) setContacts(result.contacts);
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);
  return (
    <Card title="Anyone in Contacts" subtitle="Name, email and address are filled in from the contact record">
      <SearchBox placeholder="Search contacts by name or email" value={query} onChange={(event) => setQuery(event.target.value)} />
      {contacts.length > 0 ? (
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
      ) : (
        <p className="foot-note">{searched ? "No contact matches." : "Type to search all contacts."}</p>
      )}
    </Card>
  );
}
