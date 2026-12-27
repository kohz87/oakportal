// Which step and place fixes a problem that stops sending, so a link in the problems list can take the person there.
import { CODE_WITHOUT_EMAIL } from "@/server/esigning/find-email-problems";
import type { SendProblem } from "../actions/send-problem";
import type { WizardState, WizardStepNumber } from "./wizard-types";

export interface ProblemTarget {
  step: WizardStepNumber;
  patch: Partial<WizardState>;
  focusId: string;
}

export function problemTarget(problem: SendProblem, state: Pick<WizardState, "documents">): ProblemTarget | null {
  switch (problem.code) {
    case "NO_DOCUMENTS":
    case "DOCUMENT_CHANGED":
      return { step: 1, patch: {}, focusId: "wizard-documents" };
    case "NO_SIGNERS":
      return { step: 2, patch: {}, focusId: "wizard-signers" };
    case "EMAIL_REQUIRED":
    case "ACCESS_CODE_EMAIL_REQUIRED":
    case "GROUP_MISSING":
    case "SIGNING_ORDER_MISSING":
      return { step: 2, patch: {}, focusId: problem.recipientId ? "signer-" + problem.recipientId : "wizard-signers" };
    case "DOCUMENT_WITHOUT_SIGNER": {
      const found = state.documents.findIndex((document) => document.envelopeDocumentId === problem.envelopeDocumentId);
      return {
        step: 3,
        patch: { documentIndex: Math.max(0, found), page: 1, selectedFieldKey: null, tool: "SIGNATURE" },
        focusId: "wizard-page",
      };
    }
    case "SIGNER_UNSURE": {
      const found = state.documents.findIndex((document) => document.envelopeDocumentId === problem.envelopeDocumentId);
      return { step: 3, patch: { documentIndex: Math.max(0, found), selectedFieldKey: null }, focusId: "wizard-blocks" };
    }
    case "SIGNATURE_MISSING":
      return {
        step: 3,
        patch: { activeSignerId: problem.recipientId ?? null, selectedFieldKey: null, tool: "SIGNATURE" },
        focusId: "wizard-page",
      };
    case "EXPIRY_PASSED":
    case CODE_WITHOUT_EMAIL:
      return { step: 4, patch: {}, focusId: "wizard-expiry" };
    default:
      return null;
  }
}
