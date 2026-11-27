"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { DocumentCategory, DocumentSubCategory } from "@/generated/prisma/enums";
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
  companies: { id: string; name: string }[];
  contacts: { id: string; fullName: string }[];
  contactIds: string[];
}

// Corrects the name, category, sub-category, company and contact links of a document.
export function VaultDetailsForm(props: VaultDetailsFormProps) {
  const [state, formAction, pending] = useActionState(updateVaultDocumentAction, IDLE_VAULT_STATE);
  return (
    <form action={formAction} className="stack vault-form">
      <input type="hidden" name="documentId" value={props.documentId} />
      <Field label="File name">
        <TextInput name="name" defaultValue={props.fileName} required maxLength={255} />
      </Field>
      <Field label="Category">
        <SelectInput name="category" defaultValue={props.category ?? ""} options={enumOptions(Object.values(DocumentCategory))} />
      </Field>
      <Field label="Sub-category">
        <SelectInput
          name="subCategory"
          defaultValue={props.subCategory ?? ""}
          options={enumOptions(Object.values(DocumentSubCategory))}
        />
      </Field>
      <Field label="Company">
        <SelectInput
          name="companyId"
          defaultValue={props.companyId ?? ""}
          options={[{ value: "", label: "No company" }, ...props.companies.map((c) => ({ value: c.id, label: c.name }))]}
        />
      </Field>
      <details className="vault-contacts-more">
        <summary>Change linked contacts ({props.contactIds.length})</summary>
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
      </details>
      <Button type="submit" variant="primary" disabled={pending}>
        Save corrections
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
