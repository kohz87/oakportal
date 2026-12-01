// A warning under a field. It informs but never stops the save; use FieldErrorText-style errors for that.
export function FieldWarning({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <p className="form-warn" role="status">
      {children}
    </p>
  );
}
