// One thing that stops an envelope being sent. The page lists these and never shows a stack.
export interface SendProblem {
  code: string;
  message: string;
  recipientId?: string;
  envelopeDocumentId?: string;
}
