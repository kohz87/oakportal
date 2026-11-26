import { createAndSendDocumentRequest } from "@/server/requests/create-and-send-document-request";
import type { IntakeApplier } from "./intake-applier";
import { DOCUMENT_REQUEST_ITEMS_KEY, DOCUMENT_REQUEST_RECIPIENTS_KEY } from "./field-keys";
import { toDocumentRequestInput } from "./to-document-request-input";

// An agent's document-request proposal: accepting its document list and its recipients creates the request and sends it, as the approving person, to those recipients only.
export const documentRequestApplier: IntakeApplier = {
  id: "document-request",
  claimsField: (fieldKey) => fieldKey === DOCUMENT_REQUEST_ITEMS_KEY || fieldKey === DOCUMENT_REQUEST_RECIPIENTS_KEY,
  async apply(ctx, proposal, fields) {
    await createAndSendDocumentRequest(ctx, await toDocumentRequestInput(ctx, proposal, fields));
  },
};
