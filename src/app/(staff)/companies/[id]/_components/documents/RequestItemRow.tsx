import type { RequestItemSummary } from "@/server/requests/request-summary";
import { FormActionButton } from "../../../../_shared/FormActionButton";
import { markItemReceivedAction } from "../../actions/mark-item-received-action";

export interface RequestItemRowProps {
  companyId: string;
  item: RequestItemSummary;
  canMark: boolean;
}

// One checklist line with its state. A waiting item on an open request can be marked received by staff.
export function RequestItemRow({ companyId, item, canMark }: RequestItemRowProps) {
  const received = item.status === "RECEIVED";
  const uploading = item.status === "UPLOADING";
  return (
    <div className="req-i">
      <span className={received ? "ri ok" : uploading ? "spin" : "ri"}>{received ? "✓" : null}</span>
      <span>
        {item.title}
        {received && item.fulfilledByName ? <em>Received from {item.fulfilledByName}</em> : null}
      </span>
      {canMark && !received ? (
        <FormActionButton label="Mark received" doneText="Marked as received" action={markItemReceivedAction} fields={{ itemId: item.id, companyId }} />
      ) : null}
    </div>
  );
}
