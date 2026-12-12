"use client";

import { useState, type KeyboardEvent } from "react";
import { Button, TextInput } from "@/components/ui";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import { addPerson } from "../_lib/add-person";
import type { SignerSource } from "../_lib/signer-source-types";
import { useReportPending } from "./use-report-pending";

export interface SignerPersonRowProps {
  person: SignerSource;
  showRole: boolean;
  added: boolean;
  /** Why this person cannot be added, asked before anything is written. */
  whyNot: (person: SignerSource) => string | null;
  /** A returned sentence says why the person was not added. */
  onAdd: (person: SignerSource) => string | void;
  onPending: (pending: boolean) => void;
}

// One person from Contacts or the company's people. With no email, one can be typed here; "Save to Contacts" stores it on the contact first.
export function SignerPersonRow({ person, showRole, added, whyNot, onAdd, onPending }: SignerPersonRowProps) {
  const [typed, setTyped] = useState("");
  const [saveToContacts, setSaveToContacts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const hasEmail = person.email.trim() !== "";
  useReportPending(!added && typed.trim() !== "", onPending);

  async function add() {
    if (added || saving) return;
    if (!hasEmail && typed.trim() !== "" && !isPlausibleEmail(typed.trim())) {
      setProblem("Enter a valid email address.");
      return;
    }
    setProblem(null);
    setSaving(true);
    setProblem(await addPerson({ person, typed, saveToContacts, whyNot, save: saveSignerEmailAction, add: onAdd }));
    setSaving(false);
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void add();
  }

  const line = [showRole ? person.role : "", hasEmail ? person.email : "No email"].filter((part) => part !== "").join(" · ");
  return (
    <div className="li esg-wrap-row">
      <span className="a">
        <b>{person.name}</b>
        <span>{line}</span>
        {!hasEmail ? (
          <span className="esg-person-email">
            <TextInput
              type="email"
              value={typed}
              aria-label={"Email for " + person.name}
              aria-invalid={problem !== null}
              disabled={added || saving}
              onChange={(event) => setTyped(event.currentTarget.value)}
              onKeyDown={onKey}
            />
          </span>
        ) : null}
        {!hasEmail && person.contactId !== null ? (
          <label className="row-center">
            <input
              type="checkbox"
              checked={saveToContacts}
              disabled={added || saving}
              onChange={(event) => setSaveToContacts(event.currentTarget.checked)}
            />
            Save to Contacts
          </label>
        ) : null}
        {!hasEmail && person.contactId === null && person.officerId !== null ? (
          <span className="foot-note">No contact record, so this email is used on this envelope only.</span>
        ) : null}
        {problem ? <span className="form-error">{problem}</span> : null}
      </span>
      {added ? (
        <Button size="sm" icon="check" disabled>
          Added
        </Button>
      ) : (
        <Button size="sm" icon="plus" disabled={saving} onClick={() => void add()}>
          {saving ? "Adding…" : "Add as signer"}
        </Button>
      )}
    </div>
  );
}
