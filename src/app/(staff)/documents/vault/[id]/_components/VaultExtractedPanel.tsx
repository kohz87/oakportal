"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import { DocumentCategory } from "@/generated/prisma/enums";
import { centsToInputText } from "@/server/vault/financial/cents-to-input-text";
import type { FinancialView } from "@/server/vault/financial/financial-types";
import { saveExtractedAction } from "../../actions/save-extracted-action";
import { enumOptions } from "../../_lib/enum-options";
import { IDLE_VAULT_STATE, type VaultActionState } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultExtractedPanelProps {
  documentId: string;
  category: string | null;
  companyId: string | null;
  companies: { id: string; name: string }[];
  reading: FinancialView | null;
  // True only where the Financial section applies (not a BizFile, not in the bin, and a reading or the review form exists).
  showReading: boolean;
}

// The mockup's Extracted tab: the document type and company, and, where the Financial section applies, the four values
// read from the document. It sends only what it shows. The reading's loaded values and version stamp travel in hidden
// fields, so a save is checked against what this person saw, not against what the database holds now.
export function VaultExtractedPanel(props: VaultExtractedPanelProps) {
  const { state, blocked, formProps } = useKeptForm<VaultActionState>(saveExtractedAction, IDLE_VAULT_STATE);
  const { reading, showReading } = props;
  const approved = reading?.reviewStatus === "APPROVED";
  const loaded = {
    vendorName: reading?.vendorName ?? "",
    documentNumber: reading?.documentNumber ?? "",
    documentDate: reading?.documentDate ?? "",
    amount: centsToInputText(reading?.totalCents ?? null),
  };
  return (
    <form {...formProps} className="stack vault-form">
      <input type="hidden" name="documentId" value={props.documentId} />
      {showReading ? (
        <>
          <input type="hidden" name="readingUpdatedAt" value={reading?.updatedAt ?? ""} />
          <input type="hidden" name="loadedVendorName" value={loaded.vendorName} />
          <input type="hidden" name="loadedDocumentNumber" value={loaded.documentNumber} />
          <input type="hidden" name="loadedDocumentDate" value={loaded.documentDate} />
          <input type="hidden" name="loadedAmount" value={loaded.amount} />
        </>
      ) : null}
      <Field label="Document type">
        <SelectInput name="category" defaultValue={props.category ?? ""} options={enumOptions(Object.values(DocumentCategory))} />
      </Field>
      {showReading ? (
        <>
          <Field label="Vendor">
            <TextInput name="vendorName" defaultValue={loaded.vendorName} maxLength={200} readOnly={approved} />
          </Field>
          <Field label="Document #">
            <TextInput name="documentNumber" defaultValue={loaded.documentNumber} maxLength={100} readOnly={approved} />
          </Field>
          <Field label="Document date">
            <DateInput name="documentDate" defaultValue={loaded.documentDate} readOnly={approved} />
          </Field>
          <Field label="Amount">
            <TextInput name="amount" inputMode="decimal" defaultValue={loaded.amount} maxLength={30} readOnly={approved} />
          </Field>
        </>
      ) : null}
      <Field label="Company">
        <CompanyPicker name="companyId" defaultValue={props.companyId ?? ""} options={props.companies.map((c) => ({ value: c.id, label: c.name }))} emptyLabel="No company" />
      </Field>
      <Button type="submit" disabled={blocked}>
        Save corrections
      </Button>
      <VaultFormMessage state={state} />
    </form>
  );
}
