"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { centsToInputText } from "@/server/vault/financial/cents-to-input-text";
import type { FinancialView } from "@/server/vault/financial/financial-types";
import { saveExtractedAction } from "../../actions/save-extracted-action";
import { enumOptions } from "../../_lib/enum-options";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultExtractedPanelProps {
  documentId: string;
  fileName: string;
  category: string | null;
  subCategory: string | null;
  companyId: string | null;
  companies: { id: string; name: string }[];
  contactIds: string[];
  reading: FinancialView | null;
}

// The mockup's Extracted tab: the six values read from the document as inputs, and Save corrections. The name,
// sub-category and contacts are not shown; they travel along unchanged (they are edited under File details in the "…").
export function VaultExtractedPanel(props: VaultExtractedPanelProps) {
  const [state, formAction, pending] = useActionState(saveExtractedAction, IDLE_VAULT_STATE);
  const { reading } = props;
  return (
    <form action={formAction} className="stack vault-form">
      <input type="hidden" name="documentId" value={props.documentId} />
      <input type="hidden" name="name" value={props.fileName} />
      <input type="hidden" name="subCategory" value={props.subCategory ?? ""} />
      {props.contactIds.map((id) => (
        <input key={id} type="hidden" name="contactIds" value={id} />
      ))}
      <Field label="Document type">
        <SelectInput name="category" defaultValue={props.category ?? ""} options={enumOptions(Object.values(DocumentCategory))} />
      </Field>
      <Field label="Vendor">
        <TextInput name="vendorName" defaultValue={reading?.vendorName ?? ""} maxLength={200} />
      </Field>
      <Field label="Document #">
        <TextInput name="documentNumber" defaultValue={reading?.documentNumber ?? ""} maxLength={100} />
      </Field>
      <Field label="Document date">
        <TextInput type="date" name="documentDate" defaultValue={reading?.documentDate ?? ""} />
      </Field>
      <Field label="Amount">
        <TextInput name="amount" inputMode="decimal" defaultValue={centsToInputText(reading?.totalCents ?? null)} maxLength={30} />
      </Field>
      <Field label="Company">
        <SelectInput
          name="companyId"
          defaultValue={props.companyId ?? ""}
          options={[{ value: "", label: "No company" }, ...props.companies.map((c) => ({ value: c.id, label: c.name }))]}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Save corrections
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
