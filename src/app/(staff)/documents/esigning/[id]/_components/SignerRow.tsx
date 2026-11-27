import { StatusPill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import type { EnvelopeRecipientView, EnvelopeView } from "../_lib/envelope-types";
import { recipientDetailText } from "../_lib/recipient-detail-text";
import { FixRecipientEmailForm } from "./FixRecipientEmailForm";
import { ResendRecipientButton } from "./ResendRecipientButton";

// One signer: a signature line with the status pill, the name and role, and the actions that still apply.
export function SignerRow({ envelope, recipient }: { envelope: EnvelopeView; recipient: EnvelopeRecipientView }) {
  const live = LIVE_STATUSES.includes(envelope.status);
  const open = recipient.status !== "SIGNED" && recipient.status !== "DECLINED";
  const declined = recipient.status === "DECLINED";
  return (
    <div className="stack">
      <div className={cx("signline", recipient.status === "SIGNED" ? undefined : declined ? "dec" : "wait")}>
        <span className="sig">{recipient.status === "SIGNED" ? recipient.name : ""}</span>
        <StatusPill status={recipient.status} />
      </div>
      <span className="esg-signer-line">
        <b>
          {recipient.name} <span className="esg-role">· {recipient.role ?? "Signer"}</span>
        </b>
        <span className={declined ? "esg-declined" : "esg-muted"}>{recipientDetailText(recipient)}</span>
      </span>
      {live && open ? (
        <div className="acts">
          {recipient.status === "NOTIFIED" || recipient.status === "VIEWED" ? (
            <ResendRecipientButton envelopeId={envelope.id} recipientId={recipient.id} />
          ) : null}
          <FixRecipientEmailForm envelopeId={envelope.id} recipientId={recipient.id} currentEmail={recipient.email} />
        </div>
      ) : null}
    </div>
  );
}
