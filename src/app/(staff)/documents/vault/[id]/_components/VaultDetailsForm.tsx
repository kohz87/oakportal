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

// Edits the name, category, sub-category, company and contact links of a document.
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
      <Field label="Linked contacts (hold Ctrl or Cmd to pick more than one)">
        <select name="contactIds" multiple defaultValue={props.contactIds} className="input" size={Math.min(6, Math.max(3, props.contacts.length))}>
          {props.contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.fullName}
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit" variant="primary" disabled={pending}>
        Save details
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
