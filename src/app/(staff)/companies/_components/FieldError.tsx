import { fieldErrorKey } from "@/app/(staff)/_shared/field-error-key";

export interface FieldErrorProps {
  message: string | undefined;
  /** The key (or keys) of fieldErrors this message came from: it goes as soon as the person types in the field (see useKeptForm). */
  name?: string | readonly string[];
  /** For aria-describedby on the box the message is about. */
  id?: string;
}

// Message under a form field. Renders nothing when the field has no error.
export function FieldError({ message, name, id }: FieldErrorProps) {
  if (!message) return null;
  return (
    <span id={id} className="foot-note" role="alert" data-field-error={fieldErrorKey(name)}>
      {message}
    </span>
  );
}
