"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, ButtonLink, Field, TextInput, TogglePill } from "@/components/ui";
import { isSameName } from "@/lib/contacts/is-same-name";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { updateSignerContactAction } from "../actions/update-signer-contact-action";
import { saveSignerEdit, type SignerEditMode } from "../_lib/save-signer-edit";
import type { SignerEditContext } from "../_lib/signer-edit-context";
import type { WizardSigner } from "../_lib/wizard-types";
import { useReportPending } from "./use-report-pending";
import { isOwnEmail } from "../_lib/is-own-email";

export interface SignerEditFormProps {
  signer: WizardSigner;
  others: WizardSigner[];
  context: SignerEditContext;
  /** The signer's new details; note is what to say on the row, when Contacts did not take everything. */
  onSave: (patch: { name: string; email: string; contactId: string | null }, note: string | null) => void;
  onCancel: () => void;
  /** True while something typed here differs from the signer. */
  onPending: (pending: boolean) => void;
  /** Set when the signer's email is one the contact keeps for another company. */
  emailCompany?: string;
}

// Edits a signer's name and email in place; the role stays. A toggle, on by default, saves them to the linked contact, or to Contacts when there
// is none, even when nothing changed (except an unchanged signer with no contact and no email, so no empty contact is made); never for the staff member's own signer or email. Enter saves, Escape cancels.
// Saved while the officer list is still loading, it is kept and carried out once, when the list is here.
export function SignerEditForm({ signer, others, context, onSave, onCancel, onPending, emailCompany }: SignerEditFormProps) {
  const [name, setName] = useState(signer.name);
  const [email, setEmail] = useState(signer.email);
  // Null until the person flips it: the default depends on the officer list, which may still be loading.
  const [flipped, setFlipped] = useState<boolean | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // The refusal is that another signer of this name has the address.
  const [isTwice, setIsTwice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [queued, setQueued] = useState(false);
  const busy = saving || queued;
  const nameId = useId();
  useReportPending(name !== signer.name || email !== signer.email, onPending);
  useEffect(() => {
    document.getElementById(nameId)?.focus();
  }, [nameId]);

  const { person } = context;
  // An officer with no contact yet: whether one can be made is known only once the officer list is here.
  const newOfficer = signer.contactId === null && signer.officerId !== null;
  const waiting = newOfficer && context.loading;
  const officerCanBeSaved = context.canLinkOfficer && person !== null && !person.isCompany && !person.contactUnavailable;
  // "I'm signing this document": the staff member's own address is not a client contact.
  const self = signer.contactId === null && (isOwnEmail(signer.email, context.myEmail) || isOwnEmail(email, context.myEmail));
  let mode: SignerEditMode = "none";
  if (signer.contactId !== null) {
    if (context.canUpdateContact && !person?.contactUnavailable) mode = "update";
  } else if (!self && context.canSaveContact && (!newOfficer || officerCanBeSaved)) {
    mode = "create";
  }
  // A contact-less officer who is often a firm (an auditor with no ID type) starts with the toggle off.
  const toggle = flipped ?? !(mode === "create" && person?.saveByDefault === false);

  // A marked email has no row for this company, so a new one is written as the contact's Main email.
  const typed = email.trim().toLowerCase();
  const savesAsMain = mode === "update" && toggle && Boolean(emailCompany) && typed !== "" && typed !== signer.email.toLowerCase();

  async function save() {
    if (busy) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName === "") return setProblem("Enter a name.");
    if (trimmedEmail !== "" && !isPlausibleEmail(trimmedEmail)) return setProblem("Enter a valid email address.");
    const taken = others.find((other) => other.id !== signer.id && other.email.trim().toLowerCase() === trimmedEmail.toLowerCase());
    const twice = trimmedEmail !== "" && taken !== undefined && isSameName(taken.name, trimmedName);
    setIsTwice(twice);
    if (twice) return setProblem("The other " + taken.name + " has this email already. An envelope is sent once to each address, so one of the two would never be asked to sign." + (context.askSame ? "" : " If they are one person, remove one of them."));
    if (trimmedEmail !== "" && taken) return setProblem(taken.name + " already uses this email.");
    setProblem(null);
    if (waiting) return setQueued(true);
    await write(trimmedName, trimmedEmail);
  }

  async function write(trimmedName: string, trimmedEmail: string) {
    setSaving(true);
    const result = await saveSignerEdit({
      signer: { name: signer.name, email: signer.email, contactId: signer.contactId, officerId: signer.officerId },
      name: trimmedName,
      email: trimmedEmail,
      mode,
      toggle,
      context,
      update: updateSignerContactAction,
      save: saveSignerContactAction,
    });
    setSaving(false);
    if (result.patch === null) return setProblem(result.message);
    if (result.saved) context.onSaved();
    onSave(result.patch, result.message);
  }

  // The save that waited. The inputs were locked since, so it is what was asked for.
  useEffect(() => {
    if (!queued || waiting) return;
    setQueued(false);
    // Without the officer nothing can be saved to Contacts: said first, not done silently.
    if (person === null && context.canSaveContact && context.canLinkOfficer) return setProblem((context.listFailed ? "The officer list could not be read" : "This officer is no longer in the company's list") + ", so nothing is saved yet. Press Save signer to change this envelope only.");
    void write(name.trim(), email.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the arrival of the list carries it out; the rest is read as it is then
  }, [queued, waiting]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  function onKey(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    if (!saving) onCancel();
  }

  return (
    <form noValidate className="stack" onSubmit={onSubmit} onKeyDown={onKey} aria-label={"Edit " + signer.name} aria-busy={busy}>
      <Field label="Name">
        <TextInput id={nameId} value={name} readOnly={busy} onChange={(event) => setName(event.currentTarget.value)} />
      </Field>
      <Field label="Email">
        <TextInput type="email" value={email} readOnly={busy} onChange={(event) => setEmail(event.currentTarget.value)} />
      </Field>
      {savesAsMain ? <p className="foot-note">Saved as their Main email</p> : null}
      <div className="acts">
        {mode !== "none" ? (
          <TogglePill checked={toggle} disabled={saving} label={mode === "update" ? "Update the contact" : "Save to Contacts"} onChange={setFlipped} />
        ) : waiting ? null : (
          <span className="foot-note">These changes are for this envelope only.</span>
        )}
        {signer.contactId !== null && context.canReadContacts && !person?.contactUnavailable ? (
          <ButtonLink size="sm" variant="ghost" icon="eye" href={"/contacts/" + signer.contactId} target="_blank" rel="noopener" prefetch={false} title="Opens in a new tab">
            Open contact<span className="esg-sr-only"> (opens in a new tab)</span>
          </ButtonLink>
        ) : null}
      </div>
      {problem ? (
        <p className="form-error" role="alert">
          {problem}
        </p>
      ) : null}
      {problem && isTwice ? context.askSame : null}
      {queued ? (
        <p className="foot-note" role="status">
          The officer list is still loading. This is saved as soon as it is here.
        </p>
      ) : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Saving…" : "Save signer"}
        </Button>
      </div>
    </form>
  );
}
