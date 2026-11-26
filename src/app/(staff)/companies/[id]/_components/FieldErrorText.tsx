// Messages for one field. Renders nothing when the field is fine.
export function FieldErrorText({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return <p className="co-error">{errors.join(" ")}</p>;
}
