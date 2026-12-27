import { Card, Pill } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import { agreementEffectiveSentence } from "../../_lib/agreement-effective-sentence";
import { agreementStatusView } from "../../_lib/agreement-status-view";
import type { LoadedAgreementView } from "@/server/agreements/load-agreement";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import { draftStamp } from "../_lib/draft-stamp";
import { signedLetterText } from "../_lib/signed-letter-text";
import { ActivateAgreementButton } from "./ActivateAgreementButton";
import { ActivateWithoutSigningForm } from "./ActivateWithoutSigningForm";
import { TerminateAgreementForm } from "./TerminateAgreementForm";

// Activation turns the draft into live services. Termination cancels a draft, or ends an effective agreement's services.
export function AgreementActivationCard({ view, documents }: { view: LoadedAgreementView; documents: AgreementDocument[] }) {
  if (view.status === "CANCELLED") {
    const status = agreementStatusView(view.status, view.activatedAt);
    return (
      <Card title="Activation" subtitle={status.label}>
        <Pill tone={status.tone}>{status.label}</Pill>
        {view.cancelledAt ? (
          <p>
            {view.activatedAt ? "Terminated" : "Cancelled"} on {dateText(view.cancelledAt)}.
          </p>
        ) : null}
      </Card>
    );
  }
  if (view.status === "EFFECTIVE") {
    return (
      <Card title="Activation" subtitle={view.liveServiceCount + " live services"}>
        <p>{agreementEffectiveSentence(view)}</p>
        <TerminateAgreementForm agreementId={view.id} effective liveServiceNames={view.liveServiceNames} />
      </Card>
    );
  }
  const signed = view.letterSigned ? null : signedLetterText(documents);
  return (
    <Card title="Activation" subtitle="Creates the services once the letter is signed or when you activate by hand">
      {view.activationStatus === "FAILED_RETRYABLE" ? (
        <p className="form-error full" role="alert">
          Activation after signing failed{view.activationLastError ? ": " + view.activationLastError : "."} Fix the cause and activate by hand to try again.
        </p>
      ) : null}
      {signed ? <p className="foot-note">{signed}</p> : null}
      <div className="money-row money-row-gap">
        {view.letterSigned ? <ActivateAgreementButton agreementId={view.id} stamp={draftStamp(view)} /> : <ActivateWithoutSigningForm agreementId={view.id} signed={signed} />}
      </div>
      <TerminateAgreementForm agreementId={view.id} effective={false} liveServiceNames={[]} />
    </Card>
  );
}
