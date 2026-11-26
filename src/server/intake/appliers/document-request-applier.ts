import { createAndSendDocumentRequest } from "@/server/requests/create-and-send-document-request";
import type { IntakeApplier } from "./intake-applier";
import {
  DOCUMENT_REQUEST_DUE_DATE_KEY,
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
} from "./field-keys";
import { toDocumentRequestInput } from "./to-document-request-input";

const CLAIMED = new Set([
  DOCUMENT_REQUEST_ITEMS_KEY,
  DOCUMENT_REQUEST_RECIPIENTS_KEY,
  DOCUMENT_REQUEST_MESSAGE_KEY,
  DOCUMENT_REQUEST_DUE_DATE_KEY,
]);

// An agent's document-request proposal: accepting its document list and its recipients (and, if the approver wants them, its
// message and due date) creates the request and sends it, as the approving person, to those recipients only.
export const documentRequestApplier: IntakeApplier = {
  id: "document-request",
  claimsField: (fieldKey) => CLAIMED.has(fieldKey),
  async apply(ctx, proposal, fields) {
    await createAndSendDocumentRequest(ctx, await toDocumentRequestInput(ctx, proposal, fields));
  },
};
