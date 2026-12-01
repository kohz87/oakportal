import { fieldErrorKey } from "./field-error-key";

export interface FieldMessagesProps {
  messages?: readonly string[];
  /** The key of fieldErrors these messages came from: they go as soon as the person types in the field (see useKeptForm). */
  name?: string | readonly string[];
  /** For aria-describedby on the box the messages are about. */
  id?: string;
}

// Field-level messages under an input. Renders nothing when there are none.
export function FieldMessages({ messages, name, id }: FieldMessagesProps) {
  if (!messages || messages.length === 0) return null;
  return (
    <p id={id} className="form-error" role="alert" data-field-error={fieldErrorKey(name)}>
      {messages.join(" ")}
    </p>
  );
}
