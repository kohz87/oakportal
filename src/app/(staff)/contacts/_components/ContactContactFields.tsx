import { ChipGroup, Field, TextInput } from "@/components/ui";
import { FieldErrors } from "./FieldErrors";

const PURPOSES = [
  { value: "Finance matters", label: "Finance matters" },
  { value: "HR matters", label: "HR matters" },
];

export interface ContactContactFieldsProps {
  errors: Record<string, string[]>;
  purposes: string[];
  onPurposesChange: (purposes: string[]) => void;
}

// Email and phone for a new contact. These become contact details, which the contact page then manages.
export function ContactContactFields({ errors, purposes, onPurposesChange }: ContactContactFieldsProps) {
  return (
    <div className="grid">
      <Field label="Email">
        <TextInput name="email" type="email" maxLength={200} autoComplete="off" />
        <FieldErrors messages={errors.email} />
      </Field>
      <Field label="Phone">
        <TextInput name="phone" type="tel" maxLength={20} autoComplete="off" />
        <FieldErrors messages={errors.phone} />
      </Field>
      <ChipGroup multiple options={PURPOSES} value={purposes} onChange={onPurposesChange} label="Used for" />
    </div>
  );
}
