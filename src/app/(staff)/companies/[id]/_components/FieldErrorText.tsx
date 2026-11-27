// Messages for one field. Renders nothing when the field is fine.
export function FieldErrorText({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return <p className="form-error full" role="alert">{errors.join(" ")}</p>;
}
