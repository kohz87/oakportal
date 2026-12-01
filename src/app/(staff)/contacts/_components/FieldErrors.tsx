import { fieldErrorKey } from "@/app/(staff)/_shared/field-error-key";

// Messages for one contact field. name is the key of fieldErrors they came from: they go as soon as the person types in the field.
export function FieldErrors({ messages, name }: { messages?: string[]; name?: string | readonly string[] }) {
  if (!messages || messages.length === 0) return null;
  return (
    <p className="form-error" role="alert" data-field-error={fieldErrorKey(name)}>
      {messages.join(" ")}
    </p>
  );
}
