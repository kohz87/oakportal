"use client";

import { Pill } from "@/components/ui/Pill";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";
import type { DraftLine } from "./financial-draft";

export interface FinancialLineRowProps {
  line: DraftLine;
  position: number;
  mismatch: boolean;
  onChange: (patch: Partial<Omit<DraftLine, "key">>) => void;
  onRemove: () => void;
}

// One line item: description, quantity, unit price and amount. A line whose amount is not quantity times unit price is marked.
export function FinancialLineRow({ line, position, mismatch, onChange, onRemove }: FinancialLineRowProps) {
  return (
    <tr>
      <td>{position}</td>
      <td>
        <TextInput aria-label={"Line " + position + " description"} value={line.description} onChange={(event) => onChange({ description: event.target.value })} />
      </td>
      <td>
        <TextInput aria-label={"Line " + position + " quantity"} inputMode="decimal" value={line.quantity} onChange={(event) => onChange({ quantity: event.target.value })} />
      </td>
      <td>
        <TextInput aria-label={"Line " + position + " unit price"} inputMode="decimal" value={line.unitPrice} onChange={(event) => onChange({ unitPrice: event.target.value })} />
      </td>
      <td>
        <TextInput aria-label={"Line " + position + " amount"} inputMode="decimal" value={line.amount} onChange={(event) => onChange({ amount: event.target.value })} />
      </td>
      <td>{mismatch ? <Pill tone="amber">Check amount</Pill> : null}</td>
      <td>
        <Button size="sm" variant="ghost" onClick={onRemove}>Remove</Button>
      </td>
    </tr>
  );
}
