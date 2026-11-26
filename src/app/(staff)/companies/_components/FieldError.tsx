export interface FieldErrorProps {
  message: string | undefined;
}

// Message under a form field. Renders nothing when the field has no error.
export function FieldError({ message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <span className="foot-note" role="alert">
      {message}
    </span>
  );
}
