"use client";

import { useState } from "react";
import { Button, TextInput } from "@/components/ui";
import { applySignerEmail } from "../_lib/apply-signer-email";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardSigner } from "../_lib/wizard-types";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import { SaveToContactsBox } from "./SaveToContactsBox";
import { useReportPending } from "./use-report-pending";

export interface SignerEmailBoxProps {
  signer: WizardSigner;
  person: SignerSource | null;
  loading: boolean;
  canLinkOfficer: boolean;
  others: WizardSigner[];
  /** The signer's new email; kept says whether Contacts has it and every post was linked. */
  onSaved: (patch: { email: string; contactId: string | null }, kept: { saved: boolean; linked: boolean }) => void;
  onPending: (pending: boolean) => void;
}

// Under a signer in the Signers card: the email box for a person who has none, with "Save to Contacts" and "Add email". Once the signer has an
// email, only a note that was kept from saving stays.
export function SignerEmailBox({ signer, person, loading, canLinkOfficer, others, onSaved, onPending }: SignerEmailBoxProps) {
  const [typed, setTyped] = useState("");
  const [tick, setTick] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useReportPending(signer.email === "" && typed.trim() !== "", onPending);
  if (loading || (signer.contactId === null && signer.officerId === null)) return null;
  if (signer.email !== "") {
    return note ? (
      <div className="esg-signer-email">
        <span className="foot-note esg-amber" role="status">
          {note}
        </span>
      </div>
    ) : null;
  }
  // The box mounts before the person arrives, so the tick follows the person's default once it is known.
  const ticked = tick ?? person?.saveByDefault !== false;
  const showBox = !person?.contactUnavailable && (signer.contactId !== null || (signer.officerId !== null && canLinkOfficer && person !== null && !person.isCompany));

  async function submit() {
    if (saving || typed.trim() === "") return;
    setSaving(true);
    setError(null);
    const result = await applySignerEmail({
      signer: { contactId: signer.contactId, officerId: signer.officerId },
      person,
      typed,
      saveToContacts: showBox && ticked,
      canLinkOfficer,
      others: others.map((other) => ({ name: other.name, email: other.email, contactId: other.contactId })),
      saveEmail: saveSignerEmailAction,
      link: saveSignerContactAction,
    });
    setSaving(false);
    if (result.patch === null) {
      setError(result.message);
      return;
    }
    setNote(result.message);
    setTyped("");
    onSaved(result.patch, { saved: result.saved, linked: result.linked });
  }

  return (
    <div className="esg-signer-email">
      <TextInput
        type="email"
        placeholder="Email address"
        value={typed}
        aria-label={"Email for " + signer.name}
        aria-invalid={error !== null}
        readOnly={saving}
        onChange={(event) => {
          setTyped(event.currentTarget.value);
          setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          void submit();
        }}
      />
      {showBox ? <SaveToContactsBox checked={ticked} disabled={saving} onChange={setTick} /> : null}
      <Button size="sm" disabled={typed.trim() === ""} aria-disabled={saving} onClick={() => void submit()}>
        {saving ? "Saving…" : "Add email"}
      </Button>
      {!showBox ? (
        <span className="foot-note">
          {person === null || person.contactUnavailable ? "This email is used on this envelope only." : "No contact record, so this email is used on this envelope only."}
        </span>
      ) : null}
      {error ? (
        <span className="form-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
