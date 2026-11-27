"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { DocumentSubCategory } from "@/generated/prisma/enums";
import { updateVaultDocumentAction } from "../../actions/update-vault-document-action";
import { enumOptions } from "../../_lib/enum-options";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultDetailsFormProps {
  documentId: string;
  fileName: string;
  category: string | null;
  subCategory: string | null;
  companyId: string | null;
  contacts: { id: string; fullName: string }[];
  contactIds: string[];
}

// The file details dialog (opened from the header "…"): the name, sub-category and linked contacts. The category and
// company are corrected in the Extracted tab, so they travel along unchanged.
export function VaultDetailsForm(props: VaultDetailsFormProps) {
  const [state, formAction, pending] = useActionState(updateVaultDocumentAction, IDLE_VAULT_STATE);
  return (
    <form action={formAction} className="stack vault-form">
      <input type="hidden" name="documentId" value={props.documentId} />
      <input type="hidden" name="category" value={props.category ?? ""} />
      <input type="hidden" name="companyId" value={props.companyId ?? ""} />
      <Field label="File name">
        <TextInput name="name" defaultValue={props.fileName} required maxLength={255} />
      </Field>
      <Field label="Sub-category">
        <SelectInput name="subCategory" defaultValue={props.subCategory ?? ""} options={enumOptions(Object.values(DocumentSubCategory))} />
      </Field>
      <fieldset className="vault-contacts">
        <legend>Linked contacts</legend>
        {props.contacts.length === 0 ? <p className="foot-note">No contacts to link yet.</p> : null}
        {props.contacts.map((contact) => (
          <label key={contact.id} className="vault-contact-option">
            <input type="checkbox" name="contactIds" value={contact.id} defaultChecked={props.contactIds.includes(contact.id)} />
            <span>{contact.fullName}</span>
          </label>
        ))}
      </fieldset>
      <Button type="submit" disabled={pending}>
        Save details
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
