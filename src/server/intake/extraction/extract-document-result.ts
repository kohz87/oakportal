export type ExtractDocumentResult =
  | { status: "NOT_CONFIGURED"; needsDefault?: true }
  | { status: "FAILED"; documentId: string; message: string }
  | { status: "SUCCEEDED"; documentId: string; proposalId: string }
  | { status: "EXISTS"; documentId: string; companyId: string; companyName: string }
  | { status: "WAITING"; documentId: string; proposalId: string };
