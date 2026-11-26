// Form-level error line. Renders an empty paragraph (hidden by CSS) when there is no message.
export function FormMessage({ message }: { message: string | null }) {
  return <p className="co-error" role="alert">{message ?? ""}</p>;
}
