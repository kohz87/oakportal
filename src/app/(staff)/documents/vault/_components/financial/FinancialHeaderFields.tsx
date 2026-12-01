"use client";

import { DateInput } from "@/components/ui/DateInput";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextInput } from "@/components/ui/TextInput";
import type { FinancialDraft } from "./financial-draft";

export interface FinancialHeaderFieldsProps {
  draft: FinancialDraft;
  onChange: (patch: Partial<FinancialDraft>) => void;
}

const KIND_OPTIONS = [
  { value: "INVOICE", label: "Invoice" },
  { value: "RECEIPT", label: "Receipt" },
  { value: "BILL", label: "Bill" },
];

// The header of a reading: who, which number, the dates, the currency and the three totals.
export function FinancialHeaderFields({ draft, onChange }: FinancialHeaderFieldsProps) {
  return (
    <div className="vault-fin-grid">
      <Field label="Type">
        <SelectInput options={KIND_OPTIONS} value={draft.kind} onChange={(event) => onChange({ kind: event.target.value as FinancialDraft["kind"] })} />
      </Field>
      <Field label="Vendor">
        <TextInput value={draft.vendorName} onChange={(event) => onChange({ vendorName: event.target.value })} />
      </Field>
      <Field label="Document number">
        <TextInput value={draft.documentNumber} onChange={(event) => onChange({ documentNumber: event.target.value })} />
      </Field>
      <Field label="Document date">
        <DateInput value={draft.documentDate} onChange={(event) => onChange({ documentDate: event.target.value })} />
      </Field>
      <Field label="Due date">
        <DateInput value={draft.dueDate} onChange={(event) => onChange({ dueDate: event.target.value })} />
      </Field>
      <Field label="Currency">
        <TextInput maxLength={3} value={draft.currency} onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })} />
      </Field>
      <Field label="Subtotal">
        <TextInput inputMode="decimal" value={draft.subtotal} onChange={(event) => onChange({ subtotal: event.target.value })} />
      </Field>
      <Field label="Tax">
        <TextInput inputMode="decimal" value={draft.tax} onChange={(event) => onChange({ tax: event.target.value })} />
      </Field>
      <Field label="Total">
        <TextInput inputMode="decimal" value={draft.total} onChange={(event) => onChange({ total: event.target.value })} />
      </Field>
    </div>
  );
}
