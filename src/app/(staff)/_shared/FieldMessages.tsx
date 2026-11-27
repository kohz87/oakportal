export interface FieldMessagesProps {
  messages?: readonly string[];
}

// Field-level messages under an input. Renders nothing when there are none.
export function FieldMessages({ messages }: FieldMessagesProps) {
  if (!messages || messages.length === 0) return null;
  return <p className="form-error" role="alert">{messages.join(" ")}</p>;
}
