import type { SigningPageState } from "@/server/esigning/public/signing-page-state";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { finishedText } from "../_lib/finished-text";

export interface FinishedPanelProps {
  state: SigningPageState;
  certificateId: string;
  showCertificate?: boolean;
  /** This signer has already signed. */
  signed?: boolean;
  senderName?: string | null;
  copyByEmail?: boolean;
  linkByEmail?: boolean;
  senderToldOfDecline?: boolean;
}

export function FinishedPanel({
  state,
  certificateId,
  showCertificate = true,
  signed = false,
  senderName = null,
  copyByEmail = false,
  linkByEmail = false,
  senderToldOfDecline = false,
}: FinishedPanelProps) {
  const [title, text] = finishedText({ state, signed, senderName, copyByEmail, linkByEmail, senderToldOfDecline });
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="auth-sub">{text}</p>
      {state === "completed" && showCertificate ? (
        <ButtonLink href={"/verify/" + encodeURIComponent(certificateId)} variant="default">Check the certificate</ButtonLink>
      ) : null}
    </section>
  );
}
