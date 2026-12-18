"use client";

import { useState, type ReactNode } from "react";
import { Card, SearchField } from "@/components/ui";
import type { SignerSource } from "../_lib/signer-source-types";
import { SignerPersonRow } from "./SignerPersonRow";
import { useContactSearch } from "./use-contact-search";

export interface ContactSearchCardProps {
  /** The envelope's company: its email for a contact comes first. */
  companyId?: string | null;
  isAdded: (source: SignerSource) => boolean;
  /** Adds a person; a returned sentence says why they were not added. */
  onAdd: (source: SignerSource) => string | void;
  /** The Pin button for a contact, when the person may pin. */
  pin?: (source: SignerSource) => ReactNode;
}

// Searches Contacts. Name, email and address are filled in from the contact record when added. Nothing is listed until two characters are
// typed; typing waits a moment, then searches. A loading line shows while a list is on its way, and a failure says so.
export function ContactSearchCard({ companyId = null, isAdded, onAdd, pin }: ContactSearchCardProps) {
  const [query, setQuery] = useState("");
  const { contacts, status, problem } = useContactSearch(query, companyId);
  return (
    <Card title="Anyone in Contacts" subtitle="Name, email and address are filled in from the contact record">
      <SearchField placeholder="Search contacts by name or email" value={query} onChange={setQuery} />
      {status === "idle" ? <p className="foot-note">Type at least 2 characters of a name or email.</p> : null}
      {status === "loading" ? <p className="foot-note" role="status">Loading contacts…</p> : null}
      {status === "failed" ? <p className="form-error" role="alert">{problem}</p> : null}
      {status === "done" && contacts.length > 0 ? (
        <div className="list">
          {contacts.map((contact) => (
            <SignerPersonRow key={contact.key} person={contact} showRole={false} added={isAdded(contact)} onAdd={onAdd} pin={pin?.(contact)} />
          ))}
        </div>
      ) : null}
      {status === "done" && contacts.length === 0 ? <p className="foot-note">No contact matches.</p> : null}
    </Card>
  );
}
