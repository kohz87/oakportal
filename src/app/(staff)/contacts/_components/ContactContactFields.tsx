import { Field, TextInput } from "@/components/ui";
import { FieldErrors } from "./FieldErrors";

const PURPOSES = ["Finance matters", "HR matters"];

export interface ContactContactFieldsProps {
  errors: Record<string, string[]>;
}

// Email and phone for a new contact, then the purposes as check-box chips (mockup: label.chip with a checkbox).
// These become contact details, which the contact page then manages.
export function ContactContactFields({ errors }: ContactContactFieldsProps) {
  return (
    <>
      <div className="grid contact-fields">
        <Field label="Email">
          <TextInput name="email" type="email" maxLength={200} autoComplete="off" />
          <FieldErrors messages={errors.email} />
        </Field>
        <Field label="Phone">
          <TextInput name="phone" type="tel" maxLength={20} autoComplete="off" />
          <FieldErrors messages={errors.phone} />
        </Field>
      </div>
      <div className="chips" role="group" aria-label="Used for">
        {PURPOSES.map((purpose) => (
          <label key={purpose} className="chip contact-chip-check">
            <input type="checkbox" name="purposes" value={purpose} />
            {purpose}
          </label>
        ))}
      </div>
    </>
  );
}
