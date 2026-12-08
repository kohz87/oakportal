// Shown after sending when some emails could not be delivered, or may have gone out. The signers' links still work, so staff can copy them.
export function EmailFailedNotice({ names, maybeSentNames = [] }: { names: string[]; maybeSentNames?: string[] }) {
  if (names.length === 0 && maybeSentNames.length === 0) return null;
  return (
    <>
      {names.length > 0 ? (
        <p role="alert" className="form-error full">
          {"The email could not be sent to " + names.join(", ") + ". Their signing links still work: copy them from Signing links."}
        </p>
      ) : null}
      {maybeSentNames.length > 0 ? (
        <p role="alert" className="form-error full">
          {"The email to " + maybeSentNames.join(", ") + " may have been sent: check the Sent Items of the shared mailbox before sending it again."}
        </p>
      ) : null}
    </>
  );
}
