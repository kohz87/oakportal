"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import type { SendProblem } from "../actions/send-problem";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { setDocumentVisibilityAction } from "../actions/set-document-visibility-action";
import { documentHashes } from "../_lib/document-hashes";
import { recipientInputs } from "../_lib/payload-inputs";
import type { CopyVisibility } from "../_lib/wizard-types";
import type { WizardStore } from "./wizard-store";

export interface StepDeliveryDeps {
  setProblems(problems: SendProblem[]): void;
  setChecked(checked: boolean): void;
}

// Who gets each document (step 4); and the send from step 5, which goes to the sent page or shows what is wrong.
export function useStepDelivery(store: WizardStore, deps: StepDeliveryDeps) {
  const router = useRouter();
  // Set from the first press until the send is refused, so a second press never sends twice.
  const sending = useRef(false);

  // Saves who gets the signed copy of one document.
  async function setVisibility(envelopeDocumentId: string, visibility: CopyVisibility): Promise<void> {
    const envelopeId = store.state.envelopeId;
    if (!envelopeId) return;
    store.setBusy("visibility");
    store.setError(null);
    const result = await setDocumentVisibilityAction({ envelopeId, envelopeDocumentId, visibility });
    store.setBusy(null);
    if (!result.ok) return store.setError(result.error);
    const mapDocuments = (documents: typeof store.state.documents) =>
      documents.map((document) => (document.envelopeDocumentId === envelopeDocumentId ? { ...document, visibility } : document));
    store.setState((previous) => ({ ...previous, documents: mapDocuments(previous.documents) }));
    store.markSaved({ documents: mapDocuments(store.latest.current.documents) });
  }

  // Sends the envelope. Problems that stop it are shown on step 5; otherwise the person goes to the envelope's page.
  // Nothing the person set up is cleared when it fails.
  async function send(): Promise<void> {
    const { state } = store;
    if (!state.envelopeId || sending.current) return;
    sending.current = true;
    store.setBusy("send");
    store.setError(null);
    // Stays busy once sent: the page is on its way to the envelope.
    let leaving = false;
    try {
      const result = await sendEnvelopeAction({
        envelopeId: state.envelopeId,
        seen: documentHashes(state.documents),
        signingOrder: state.order,
        recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
        delivery: state.delivery,
      });
      if (!result.ok) return store.setError("Not sent. " + (formSummaryText(result, []) || result.error));
      if (!result.sent) {
        deps.setProblems(result.problems);
        deps.setChecked(true);
        store.setError("Not sent. Fix the problems listed.");
        return;
      }
      // "sent" lets the envelope's page ask a sender who is also a signer whether to sign now.
      const query = [
        "sent=1",
        result.emailFailed.length > 0 ? "emailFailed=" + result.emailFailed.join(",") : "",
        result.emailMaybeSent.length > 0 ? "emailMaybeSent=" + result.emailMaybeSent.join(",") : "",
      ].filter(Boolean);
      leaving = true;
      router.push("/documents/esigning/" + state.envelopeId + "?" + query.join("&"));
    } catch {
      store.setError("We could not confirm that the envelope was sent. Open it from the e-signing list before trying again.");
    } finally {
      if (!leaving) {
        sending.current = false;
        store.setBusy(null);
      }
    }
  }

  return { setVisibility, send };
}
