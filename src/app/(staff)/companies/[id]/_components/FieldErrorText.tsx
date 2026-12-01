import { fieldErrorKey } from "@/app/(staff)/_shared/field-error-key";

// Messages for one field. Renders nothing when the field is fine. name is the key of fieldErrors they came from: they go as soon
// as the person types in the field (see useKeptForm), even when they sit outside its .field.
export function FieldErrorText({ errors, name }: { errors?: string[]; name?: string | readonly string[] }) {
  if (!errors || errors.length === 0) return null;
  return (
    <p className="form-error full" role="alert" data-field-error={fieldErrorKey(name)}>
      {errors.join(" ")}
    </p>
  );
}
