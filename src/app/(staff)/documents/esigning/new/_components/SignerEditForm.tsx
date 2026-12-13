"use client";

import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import type { WizardSigner } from "../_lib/wizard-types";
import { useReportPending } from "./use-report-pending";

export interface SignerEditFormProps {
  signer: WizardSigner;
  others: WizardSigner[];
  onSave: (patch: { name: string; role: string; email: string }) => void;
  onCancel: () => void;
  /** True while something typed here differs from the signer. */
  onPending: (pending: boolean) => void;
}

// Edits a signer's name, role and email in place. Enter saves, Escape cancels; with a contact, the new email can also be saved to Contacts.
export function SignerEditForm({ signer, others, onSave, onCancel, onPending }: SignerEditFormProps) {
  const [name, setName] = useState(signer.name);
  const [role, setRole] = useState(signer.role);
  const [email, setEmail] = useState(signer.email);
  const [saveToContacts, setSaveToContacts] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const nameId = useId();
  useReportPending(name !== signer.name || role !== signer.role || email !== signer.email, onPending);
  useEffect(() => {
    document.getElementById(nameId)?.focus();
  }, [nameId]);

  async function save() {
    if (saving) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName === "") return setProblem("Enter a name.");
    if (trimmedEmail !== "" && !isPlausibleEmail(trimmedEmail)) return setProblem("Enter a valid email address.");
    const taken = others.find((other) => other.id !== signer.id && other.email.trim().toLowerCase() === trimmedEmail.toLowerCase());
    if (trimmedEmail !== "" && taken) return setProblem(taken.name + " already uses this email.");
    const changed = trimmedEmail.toLowerCase() !== signer.email.trim().toLowerCase();
    if (signer.contactId !== null && saveToContacts && changed && trimmedEmail !== "") {
      setSaving(true);
      const result = await saveSignerEmailAction({ contactId: signer.contactId, email: trimmedEmail }).catch(() => null);
      setSaving(false);
      if (!result) return setProblem("The email could not be saved to Contacts. Check your connection and try again.");
      if (!result.ok) return setProblem(result.error);
    }
    setProblem(null);
    onSave({ name: trimmedName, role: role.trim() || "Signer", email: trimmedEmail });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  function onKey(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    onCancel();
  }

  return (
    <form noValidate className="stack" onSubmit={onSubmit} onKeyDown={onKey} aria-label={"Edit " + signer.name}>
      <Field label="Name">
        <TextInput id={nameId} value={name} onChange={(event) => setName(event.currentTarget.value)} />
      </Field>
      <Field label="Role">
        <TextInput value={role} onChange={(event) => setRole(event.currentTarget.value)} />
      </Field>
      <Field label="Email">
        <TextInput type="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} />
      </Field>
      {signer.contactId !== null ? (
        <label className="row-center">
          <input type="checkbox" checked={saveToContacts} onChange={(event) => setSaveToContacts(event.currentTarget.checked)} />
          Save to Contacts, replacing the contact&apos;s main email
        </label>
      ) : null}
      {problem ? (
        <p className="form-error" role="alert">
          {problem}
        </p>
      ) : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Saving…" : "Save signer"}
        </Button>
      </div>
    </form>
  );
}
