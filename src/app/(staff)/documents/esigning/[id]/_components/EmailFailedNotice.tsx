import { joinNames } from "@/lib/labels/join-names";

export interface EmailFailedNoticeProps {
  names: string[];
  maybeSentNames?: string[];
  notEmailedNames?: string[];
  /** Signers for whom no email is recorded: the server ended before it was. */
  unrecordedNames?: string[];
  /** "Send again" is offered in the Signers list; without it the way on is their link. */
  canSendAgain?: boolean;
}

// Shown when some emails could not be delivered, may have gone out, are not recorded, or never left because email is not set up here. The signers'
// links still work, so staff can copy them.
export function EmailFailedNotice({ names, maybeSentNames = [], notEmailedNames = [], unrecordedNames = [], canSendAgain = false }: EmailFailedNoticeProps) {
  if (names.length === 0 && maybeSentNames.length === 0 && notEmailedNames.length === 0 && unrecordedNames.length === 0) return null;
  return (
    <>
      {notEmailedNames.length > 0 ? (
        <p className="foot-note esg-amber full">
          {"Nothing was emailed to " + notEmailedNames.join(", ") + ": email is not set up here. Copy their links from the Signers list."}
        </p>
      ) : null}
      {unrecordedNames.length > 0 ? (
        <p role="alert" className="form-error full">
          {"No email is recorded for " + joinNames(unrecordedNames) + ", so the signing link may not have reached them. " + (canSendAgain ? "Use “Send again” in the Signers list." : "Copy the link from the Signers list.")}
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
