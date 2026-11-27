export function FieldErrors({ messages }: { messages?: string[] }) {
  if (!messages || messages.length === 0) return null;
  return <p className="form-error" role="alert">{messages.join(" ")}</p>;
}
