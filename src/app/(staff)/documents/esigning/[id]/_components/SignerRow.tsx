import { StatusPill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import type { EnvelopeRecipientView } from "../_lib/envelope-types";
import { recipientDetailText } from "../_lib/recipient-detail-text";

// One signer: a signature line with the status pill, then the name, role and detail. The actions that still apply are in
// the header "…", labelled with the signer's name.
export function SignerRow({ recipient }: { recipient: EnvelopeRecipientView }) {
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
        <span className="esg-signer-end">
          <span className={declined ? "esg-declined" : "esg-muted"}>{recipientDetailText(recipient)}</span>
        </span>
      </span>
    </div>
  );
}
