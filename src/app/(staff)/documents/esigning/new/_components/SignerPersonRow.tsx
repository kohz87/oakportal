"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { Button, TextInput } from "@/components/ui";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import { addPerson, type AddPersonResult } from "../_lib/add-person";
import { signerEmailProblem } from "../_lib/signer-email-problem";
import type { SignerSource } from "../_lib/signer-source-types";
import { SaveToContactsBox } from "./SaveToContactsBox";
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
  /** The person may create contacts and edit officers, so an officer with no contact record can be saved. */
  canLinkOfficer?: boolean;
  /** Contacts already on the signer list, so one person is not added twice under another email. */
  signerContactIds?: string[];
}

// One person from Contacts or the company's people. With no email, one can be typed here; "Save to Contacts" stores it first,
// creating the contact for an officer who has none.
export function SignerPersonRow({ person, showRole, added, whyNot, onAdd, onPending, canLinkOfficer = false, signerContactIds }: SignerPersonRowProps) {
  const [typed, setTyped] = useState("");
  const [saveToContacts, setSaveToContacts] = useState(person.saveByDefault !== false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<AddPersonResult | null>(null);
  const [badEmail, setBadEmail] = useState(false);
  const hasEmail = person.email.trim() !== "";
  const officerBox =
    !hasEmail && person.contactId === null && person.officerId !== null && canLinkOfficer && !person.isCompany && !person.contactUnavailable;
  const saveBox = !hasEmail && !person.contactUnavailable && (person.contactId !== null || officerBox);
  // Once the row has an email the box for typing one is gone, so what was typed there no longer waits to be added.
  useReportPending(!added && !hasEmail && typed.trim() !== "", onPending);
  // What was said belongs to the state it was said in: a note goes when the signer is removed, a refusal when they are added.
  useEffect(() => {
    setResult((previous) => (previous && previous.added !== added ? null : previous));
  }, [added]);
  // A note shows only while the person is added, a refusal only while they are not.
  const message = result && result.added === added ? result.message : null;

  async function add() {
    if (added || saving) return;
    const wrong = !hasEmail && typed.trim() !== "" ? signerEmailProblem(typed, "Enter a valid email address.") : null;
    if (wrong) {
      setBadEmail(true);
      setResult({ added: false, message: wrong });
      return;
    }
    setBadEmail(false);
    setResult(null);
    setSaving(true);
    const answer = await addPerson({
      person,
      typed,
      saveToContacts: saveBox && saveToContacts,
      whyNot,
      save: saveSignerEmailAction,
      link: saveSignerContactAction,
      signerContactIds,
      add: onAdd,
    });
    setResult(answer);
    // Nothing was saved, so the box does not stay ticked.
    if (answer.added && answer.message) setSaveToContacts(false);
    setSaving(false);
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void add();
  }

  const line = [showRole ? person.role : "", hasEmail ? person.email : person.contactUnavailable ? "" : "No email"].filter((part) => part !== "").join(" · ");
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
              aria-invalid={badEmail}
              disabled={added}
              readOnly={saving}
              onChange={(event) => {
                setTyped(event.currentTarget.value);
                setBadEmail(false);
                setResult(null);
              }}
              onKeyDown={onKey}
            />
          </span>
        ) : null}
        {saveBox ? <SaveToContactsBox checked={saveToContacts} disabled={added} onChange={(on) => (saving ? undefined : setSaveToContacts(on))} /> : null}
        {!hasEmail && !saveBox && person.officerId !== null ? (
          <span className="foot-note">
            {person.contactUnavailable ? "This email is used on this envelope only." : "No contact record, so this email is used on this envelope only."}
          </span>
        ) : null}
        {message ? (
          <span className={added ? "foot-note esg-amber" : "form-error"} role={added ? "status" : "alert"}>
            {message}
          </span>
        ) : null}
      </span>
      {added ? (
        <Button size="sm" icon="check" disabled>
          Added
        </Button>
      ) : (
        <Button size="sm" icon="plus" aria-disabled={saving} onClick={() => void add()}>
          {saving ? "Adding…" : "Add as signer"}
        </Button>
      )}
    </div>
  );
}
