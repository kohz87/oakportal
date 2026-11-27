// Shown after sending when some emails could not be delivered. The signers' links still work, so staff can copy them.
export function EmailFailedNotice({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <p role="alert" className="form-error full">
      {"The email could not be sent to " + names.join(", ") + ". Their signing links still work: copy them from Signing links."}
    </p>
  );
}
