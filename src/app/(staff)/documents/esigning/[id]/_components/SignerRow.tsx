import { StatusPill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import type { EnvelopeRecipientView } from "../_lib/envelope-types";
import { recipientDetailText } from "../_lib/recipient-detail-text";

// One signer: a signature line with the status pill, then the name, role and detail. The actions that still apply are in
// the header "…", labelled with the signer's name.
export function SignerRow({ recipient, envelopeStatus }: { recipient: EnvelopeRecipientView; envelopeStatus: string }) {
  const declined = recipient.status === "DECLINED";
  // A stopped envelope has no working links: a signer who had not finished shows the envelope's end state.
  const stopped = ["VOIDED", "DECLINED", "EXPIRED"].includes(envelopeStatus) && recipient.status !== "SIGNED" && !declined;
  const pillStatus = stopped && envelopeStatus !== "DECLINED" ? envelopeStatus : recipient.status;
  return (
    <div className="stack">
      <div className={cx("signline", recipient.status === "SIGNED" ? undefined : declined ? "dec" : "wait")}>
        <span className="sig">{recipient.status === "SIGNED" ? recipient.name : ""}</span>
        <StatusPill status={pillStatus} />
      </div>
      <span className="esg-signer-line">
        <b>
          {recipient.name} <span className="esg-role">· {recipient.role ?? "Signer"}</span>
        </b>
        <span className="esg-signer-end">
          <span className={declined ? "esg-declined" : "esg-muted"}>{stopped ? "Link no longer works" : recipientDetailText(recipient)}</span>
        </span>
      </span>
    </div>
  );
}
