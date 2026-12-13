// Shown when some emails could not be delivered, may have gone out, or never left because email is not set up here. The signers'
// links still work, so staff can copy them.
export function EmailFailedNotice({ names, maybeSentNames = [], notEmailedNames = [] }: { names: string[]; maybeSentNames?: string[]; notEmailedNames?: string[] }) {
  if (names.length === 0 && maybeSentNames.length === 0 && notEmailedNames.length === 0) return null;
  return (
    <>
      {notEmailedNames.length > 0 ? (
        <p className="foot-note esg-amber full">
          {"Nothing was emailed to " + notEmailedNames.join(", ") + ": email is not set up here. Copy their links from the Signers list."}
        </p>
      ) : null}
      {names.length > 0 ? (
        <p role="alert" className="form-error full">
          {"The email could not be sent to " + names.join(", ") + ". Their signing links still work: copy them from the Signers list."}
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
