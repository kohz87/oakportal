import { StatusPill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import type { EnvelopeRecipientView } from "../_lib/envelope-types";
import { recipientDetailText } from "../_lib/recipient-detail-text";
import { stoppedSignerText } from "../_lib/stopped-signer-text";

// One signer: a signature line with the status pill, then the name, role and detail. The actions that still apply are in
// the header "…", labelled with the signer's name.
export function SignerRow({ recipient, envelopeStatus, linkOnly = false }: { recipient: EnvelopeRecipientView; envelopeStatus: string; linkOnly?: boolean }) {
  const declined = recipient.status === "DECLINED";
  // A stopped envelope: a signer who had not finished shows the envelope's end state. envelopeStatus is the effective status, so
  // an envelope past its expiry already reads EXPIRED here.
  const stoppedText = stoppedSignerText(recipient.status, envelopeStatus);
  const pillStatus = stoppedText !== null && envelopeStatus !== "DECLINED" ? envelopeStatus : recipient.status;
  return (
    <div className="stack">
      <div className={cx("signline", recipient.status === "SIGNED" ? undefined : declined ? "dec" : "wait")}>
        <span className="sig" title={recipient.status === "SIGNED" ? recipient.name : undefined}>{recipient.status === "SIGNED" ? recipient.name : ""}</span>
        <StatusPill status={pillStatus} />
      </div>
      <span className="esg-signer-line">
        <b>
          {recipient.name} <span className="esg-role">· {recipient.role ?? "Signer"}</span>
        </b>
        <span className="esg-signer-end">
          <span className={declined ? "esg-declined" : "esg-muted"}>{stoppedText ?? recipientDetailText(recipient, linkOnly)}</span>
        </span>
      </span>
    </div>
  );
}
