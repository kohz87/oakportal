export type ExtractDocumentResult =
  | { status: "NOT_CONFIGURED" }
  | { status: "FAILED"; documentId: string; message: string }
  | { status: "SUCCEEDED"; documentId: string; proposalId: string };
