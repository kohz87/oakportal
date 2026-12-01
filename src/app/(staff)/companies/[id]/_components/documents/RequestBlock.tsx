import { ButtonLink, Pill, ProgressBar } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { RequestSummary } from "@/server/requests/request-summary";
import { summarizeRequestItems } from "@/server/requests/summarize-request-items";
import { FormActionButton } from "../../../../_shared/FormActionButton";
import { cancelDocumentRequestAction } from "../../actions/cancel-document-request-action";
import { resendFailedRecipientsAction } from "../../actions/resend-failed-recipients-action";
import { sendDocumentRequestAction } from "../../actions/send-document-request-action";
import { CopyLinkButton } from "./CopyLinkButton";
import { RequestItemRow } from "./RequestItemRow";

export interface RequestBlockProps {
  companyId: string;
  request: RequestSummary;
}

// One request: who it went to, when, its checklist, and the actions that fit its state.
export function RequestBlock({ companyId, request }: RequestBlockProps) {
  const progress = summarizeRequestItems(request.items.map((item) => item.status));
  const cancelled = request.status === "REQUEST_CANCELLED";
  const resolved = request.status === "REQUEST_RESOLVED";
  const open = !cancelled && !resolved;
  const sent = request.sentAt ? formatDate(request.sentAt) : null;
  const due = request.dueDate ? " · due " + formatDate(request.dueDate) : "";
  const when = cancelled ? "Cancelled" : sent ? "Sent " + sent + due : "Not sent yet";
  const fields = { requestId: request.id, companyId };
  return (
    <div className="req">
      <div className="req-h">
        <b>{request.recipientNames.join(", ") || "No recipients"}</b>
        <span>{when} · {progress.received} of {progress.total} received</span>
      </div>
      {sent && request.unsentRecipientNames.length > 0 ? (
        <p className="req-warn" role="alert">
          Not everyone was emailed. {request.unsentRecipientNames.join(", ")} did not get the link. Check the outbox, then send again to them.
        </p>
      ) : null}
      <ProgressBar value={progress.percent} label="Documents received" />
      {request.items.map((item) => (
        <RequestItemRow key={item.id} companyId={companyId} item={item} canMark={open} />
      ))}
      <div className="acts">
        {open && !sent ? (
          <FormActionButton label="Send now" doneText="Request sent" icon="send" action={sendDocumentRequestAction} fields={fields} />
        ) : null}
        {open && sent && request.unsentRecipientNames.length > 0 ? (
          <FormActionButton label="Send again to those not emailed" doneText="Request sent again" icon="send" action={resendFailedRecipientsAction} fields={fields} />
        ) : null}
        {open && sent ? <CopyLinkButton requestId={request.id} /> : null}
        {open && sent ? (
          <ButtonLink size="sm" icon="eye" href={"/preview/request/" + request.id + "?back=" + encodeURIComponent("/companies/" + companyId)}>
            Preview as client
          </ButtonLink>
        ) : null}
        {open ? <FormActionButton label="Cancel request" doneText="Request cancelled" action={cancelDocumentRequestAction} fields={fields} /> : null}
        {cancelled ? <Pill tone="grey">Cancelled</Pill> : null}
        {resolved ? <Pill tone="green">All received</Pill> : null}
      </div>
    </div>
  );
}
