import { Field, TextInput } from "@/components/ui";
import { FieldErrors } from "./FieldErrors";

const PURPOSES = ["Finance matters", "HR matters"];

export interface ContactContactFieldsProps {
  errors: Record<string, string[]>;
  /** The saved main email and phone when editing. */
  initialEmail?: string;
  initialPhone?: string;
  /** Edit only: the saved details these boxes were opened on. */
  emailDetailId?: string;
  phoneDetailId?: string;
  /** The "Used for" tick boxes only when adding: they set the purposes of the new email and phone. */
  withPurposes?: boolean;
}

// Email and phone for a contact, then (when adding) the purposes as check-box chips (mockup: label.chip with a checkbox).
// Adding makes them contact details; editing changes the main email and phone, and blank removes it. More details are added from the contact page.
export function ContactContactFields({ errors, initialEmail = "", initialPhone = "", emailDetailId, phoneDetailId, withPurposes = true }: ContactContactFieldsProps) {
  return (
    <>
      {withPurposes ? null : (
        <>
          <input type="hidden" name="emailDetailId" value={emailDetailId ?? ""} />
          <input type="hidden" name="emailSaved" value={initialEmail} />
          <input type="hidden" name="phoneDetailId" value={phoneDetailId ?? ""} />
          <input type="hidden" name="phoneSaved" value={initialPhone} />
        </>
      )}
      <div className="grid contact-fields">
        <Field label="Email">
          <TextInput name="email" type="email" maxLength={200} autoComplete="off" defaultValue={initialEmail} />
          <FieldErrors messages={errors.email} />
        </Field>
        <Field label="Phone">
          <TextInput name="phone" type="tel" maxLength={20} autoComplete="off" defaultValue={initialPhone} />
          <FieldErrors messages={errors.phone} />
        </Field>
      </div>
      {withPurposes ? (
        <div className="chips" role="group" aria-label="Used for">
          {PURPOSES.map((purpose) => (
            <label key={purpose} className="chip contact-chip-check">
              <input type="checkbox" name="purposes" value={purpose} />
              {purpose}
            </label>
          ))}
        </div>
      ) : null}
    </>
  );
}
