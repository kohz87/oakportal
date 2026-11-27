"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type KeyboardEvent } from "react";
import { Button, Icon } from "@/components/ui";
import type { LinkOption } from "@/server/intake/list-link-options";
import { linkRecordAction } from "../actions/link-record-action";

export interface IntakeLinkRecordProps {
  proposalId: string;
  companyName: string | null;
  contactName: string | null;
  companies: LinkOption[];
  contacts: LinkOption[];
  disabled: boolean;
}

// Links the item to a company and a contact by name, using the datalist pattern of the e-signing company picker.
// A blank box clears that link; a name that is not in the list is refused.
export function IntakeLinkRecord({ proposalId, companyName, contactName, companies, contacts, disabled }: IntakeLinkRecordProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function commit(kind: "company" | "contact", value: string) {
    const options = kind === "company" ? companies : contacts;
    const current = kind === "company" ? companyName : contactName;
    const typed = value.trim().toLowerCase();
    if (typed === (current ?? "").toLowerCase()) return;
    const match = typed ? options.find((option) => option.name.toLowerCase() === typed) : undefined;
    if (typed && !match) {
      setError("Pick a " + kind + " from the list.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const id = match?.id ?? null;
      const result = kind === "company"
        ? await linkRecordAction(proposalId, { companyId: id })
        : await linkRecordAction(proposalId, { contactId: id });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function onKey(kind: "company" | "contact", event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    commit(kind, event.currentTarget.value);
  }

  if (!open) {
    return (
      <span className="acts">
        <Button size="sm" icon="link" onClick={() => setOpen(true)}>
          Link to a record
        </Button>
      </span>
    );
  }

  return (
    <span className="stack">
      <label className="field cofield">
        Company
        <span className="filter">
          <Icon name="search" size={16} />
          <input
            key={"company-" + (companyName ?? "none")}
            list={"intake-link-companies-" + proposalId}
            aria-label="Link to company"
            placeholder="Search companies"
            disabled={disabled || pending}
            defaultValue={companyName ?? ""}
            onBlur={(event) => commit("company", event.currentTarget.value)}
            onKeyDown={(event) => onKey("company", event)}
          />
        </span>
        <datalist id={"intake-link-companies-" + proposalId}>
          {companies.map((option) => (
            <option key={option.id} value={option.name} label={option.detail ?? undefined} />
          ))}
        </datalist>
      </label>
      <label className="field cofield">
        Contact
        <span className="filter">
          <Icon name="search" size={16} />
          <input
            key={"contact-" + (contactName ?? "none")}
            list={"intake-link-contacts-" + proposalId}
            aria-label="Link to contact"
            placeholder="Search contacts"
            disabled={disabled || pending}
            defaultValue={contactName ?? ""}
            onBlur={(event) => commit("contact", event.currentTarget.value)}
            onKeyDown={(event) => onKey("contact", event)}
          />
        </span>
        <datalist id={"intake-link-contacts-" + proposalId}>
          {contacts.map((option) => (
            <option key={option.id} value={option.name} label={option.detail ?? undefined} />
          ))}
        </datalist>
      </label>
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
    </span>
  );
}
