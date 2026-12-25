"use client";

import { useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { ContactSearchPicker, type ContactPick } from "@/app/(staff)/_shared/ContactSearchPicker";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/useToast";
import { linkResponseRecordAction } from "../actions/link-response-record-action";
import { linkToasts } from "./link-toasts";

export interface LinkResponseDialogProps {
  kind: "company" | "contact";
  formId: string;
  submissionId: string;
  current: ContactPick | null;
  /** The first companies by name, so the company list is not empty before anything is typed. */
  companyOptions?: readonly { value: string; label: string }[];
  open: boolean;
  onClose: () => void;
}

// Links a response to one company or contact. It only sets the link: the answers are not copied and the record is not changed.
// Remove link clears it. The company picker is the shared one; the contact is found by name or email as the person types.
export function LinkResponseDialog({ kind, formId, submissionId, current, companyOptions = [], open, onClose }: LinkResponseDialogProps) {
  const { toast } = useToast();
  const [chosen, setChosen] = useState<ContactPick | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const noun = kind === "company" ? "company" : "contact";

  async function save(id: string | null) {
    setPending(true);
    setError(null);
    const result = await linkResponseRecordAction(formId, submissionId, kind, id);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    for (const message of linkToasts(kind, id, result.intakeSkipped)) toast(message);
    onClose();
  }

  const canLink = chosen !== null && chosen.id !== current?.id;
  // The current company is always an option, so the field can show its name.
  const options = current && !companyOptions.some((option) => option.value === current.id) ? [{ value: current.id, label: current.name }, ...companyOptions] : companyOptions;
  return (
    <Dialog open={open} onClose={onClose} label={"Link " + noun} keepWhenTyped>
      <h2>{"Link " + noun}</h2>
      <p>{"This only links the response. It doesn't change the " + noun + "'s details."}</p>
      {kind === "company" ? (
        <CompanyPicker
          name="companyId"
          aria-label="Company"
          selectOnFocus
          options={options}
          defaultValue={current?.id ?? ""}
          onChange={(value, label) => setChosen(value ? { id: value, name: label ?? "" } : null)}
        />
      ) : (
        <ContactSearchPicker chosen={chosen} onChoose={setChosen} />
      )}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="acts">
        {current ? (
          <Button type="button" variant="ghost" disabled={pending} onClick={() => save(null)}>
            Remove link
          </Button>
        ) : null}
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="primary" disabled={!canLink || pending} onClick={() => chosen && save(chosen.id)}>
          Link
        </Button>
      </div>
    </Dialog>
  );
}
