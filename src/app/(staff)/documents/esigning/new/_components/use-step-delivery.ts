"use client";

import { useRouter } from "next/navigation";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import type { SendProblem } from "../actions/send-problem";
import { saveDeliveryAction } from "../actions/save-delivery-action";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { setDocumentVisibilityAction } from "../actions/set-document-visibility-action";
import { recipientInputs } from "../_lib/payload-inputs";
import type { CopyVisibility, WizardStepNumber } from "../_lib/wizard-types";
import type { WizardStore } from "./wizard-store";

export interface StepDeliveryDeps {
  goTo(step: WizardStepNumber): void;
  validateNow(envelopeId: string): Promise<void>;
  setProblems(problems: SendProblem[]): void;
  setChecked(checked: boolean): void;
}

// Step 4: delivery, access and copies, saved before step 5; and the send from step 5, which goes to the sent page or shows what is wrong.
export function useStepDelivery(store: WizardStore, deps: StepDeliveryDeps) {
  const router = useRouter();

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

  async function nextFromDelivery(): Promise<void> {
    const { state } = store;
    if (!state.envelopeId) return;
    store.setBusy("save");
    store.setError(null);
    const result = await saveDeliveryAction({
      envelopeId: state.envelopeId,
      signingOrder: state.order,
      recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
      delivery: state.delivery,
    });
    store.setBusy(null);
    if (!result.ok) return store.setError(formSummaryText(result, []) || result.error);
    store.markSaved({ signers: state.signers, copyTo: state.copyTo, order: state.order, delivery: state.delivery });
    deps.goTo(5);
    void deps.validateNow(state.envelopeId);
  }

  // Sends the envelope. Problems that stop it are shown on step 5; otherwise the person goes to the envelope's page.
  async function send(): Promise<void> {
    const { state } = store;
    if (!state.envelopeId) return;
    store.setBusy("send");
    store.setError(null);
    const result = await sendEnvelopeAction({
      envelopeId: state.envelopeId,
      signingOrder: state.order,
      recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
      delivery: state.delivery,
    });
    store.setBusy(null);
    if (!result.ok) return store.setError(formSummaryText(result, []) || result.error);
    if (!result.sent) {
      deps.setProblems(result.problems);
      deps.setChecked(true);
      return;
    }
    const query = [
      result.emailFailed.length > 0 ? "emailFailed=" + result.emailFailed.join(",") : "",
      result.emailMaybeSent.length > 0 ? "emailMaybeSent=" + result.emailMaybeSent.join(",") : "",
    ].filter(Boolean);
    router.push("/documents/esigning/" + state.envelopeId + (query.length > 0 ? "?" + query.join("&") : ""));
  }

  return { setVisibility, nextFromDelivery, send };
}
