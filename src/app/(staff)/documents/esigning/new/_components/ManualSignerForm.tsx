"use client";

import { useRef, useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, Card, Field, TextInput, TogglePill } from "@/components/ui";
import { saveSignerContactAction } from "../actions/save-signer-contact-action";
import { addManualSigner } from "../_lib/add-manual-signer";
import { signerEmailProblem } from "../_lib/signer-email-problem";
import { useReportPending } from "./use-report-pending";
import { isOwnEmail } from "../_lib/is-own-email";

export interface ManualSignerFormProps {
  /** Adds the person; a returned sentence says why they were not added, and the typed values stay. */
  onAdd: (input: { name: string; role: string; email: string; contactId: string | null }) => string | void;
  onPending: (pending: boolean) => void;
  /** The person may create contacts, so "Save to Contacts" is offered. */
  canSaveContact?: boolean;
  /** Why this person cannot be added, asked before anything is written. */
  whyNot?: (person: { contactId: string | null; name: string; email: string }) => string | null;
  signerContactIds?: string[];
  /** The signed-in person's email, which is never saved to Contacts. */
  myEmail?: string;
}

// Someone who is not in Contacts. Email is optional when the link is shared by hand. "Save to Contacts", on by default, makes a contact from
// the name and any email, or links the contact that already has the email.
export function ManualSignerForm({ onAdd, onPending, canSaveContact = false, whyNot = () => null, signerContactIds = [], myEmail = "" }: ManualSignerFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Signer");
  const [email, setEmail] = useState("");
  const [missing, setMissing] = useState(false);
  const [emailProblem, setEmailProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState("");
  const [save, setSave] = useState(true);
  const [saving, setSaving] = useState(false);
  // Said after the person was added, when nothing was saved to Contacts.
  const [note, setNote] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const offerSave = canSaveContact && !isOwnEmail(email, myEmail);
  const quiet = () => {
    setRefused("");
    setNote("");
  };

  async function submit() {
    if (saving) return;
    const nameMissing = !name.trim();
    const wrong = email.trim() !== "" ? signerEmailProblem(email, "Enter an email address like name@example.com.") : null;
    setMissing(nameMissing);
    setEmailProblem(wrong);
    if (nameMissing || wrong) return;
    quiet();
    setSaving(true);
    const answer = await addManualSigner({
      name: name.trim(),
      role: role.trim() || "Signer",
      email: email.trim(),
      save: offerSave && save,
      signerContactIds,
      whyNot,
      saveContact: saveSignerContactAction,
      add: onAdd,
    });
    setSaving(false);
    if (!answer.added) {
      setRefused(answer.message ?? "");
      return;
    }
    setNote(answer.message ?? "");
    setName("");
    setEmail("");
    setSave(true);
    // Ready for the next person, wherever the focus was when they were added.
    form.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
  }

  useReportPending(name.trim() !== "" || email.trim() !== "", onPending);
  return (
    <Card title="Someone else" subtitle="Email is optional with a manual link">
      <form
        ref={form}
        aria-busy={saving}
        className="grid esg-signer-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field label="Name">
          <TextInput name="name" value={name} readOnly={saving} onChange={(event) => { setName(event.target.value); setMissing(false); quiet(); }} required aria-invalid={missing ? true : undefined} />
          {missing ? <FieldMessages name="name" messages={["Enter the signer's name."]} /> : null}
        </Field>
        <Field label="Role">
          <TextInput value={role} readOnly={saving} onChange={(event) => setRole(event.target.value)} />
        </Field>
        <Field label="Email (optional)">
          <TextInput type="email" name="email" placeholder="name@client.example" value={email} readOnly={saving} onChange={(event) => { setEmail(event.target.value); setEmailProblem(null); quiet(); }} aria-invalid={emailProblem ? true : undefined} />
          {emailProblem ? <FieldMessages name="email" messages={[emailProblem]} /> : null}
        </Field>
        {/* Before the button, so the keyboard reaches the toggle before adding. */}
        {offerSave ? <TogglePill className="full" label="Save to Contacts" checked={save} onChange={(on) => (saving ? undefined : setSave(on))} /> : null}
        <Button type="submit" icon="plus" className="full esg-add-signer" aria-disabled={saving}>
          {saving ? "Adding…" : "Add signer"}
        </Button>
        {refused ? (
          <p className="form-error full" role="alert">
            {refused}
          </p>
        ) : null}
        {note ? (
          <p className="foot-note esg-amber full" role="status">
            {note}
          </p>
        ) : null}
      </form>
    </Card>
  );
}
