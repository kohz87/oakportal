// The choices made on the upload screen, sent with each file.
export interface UploadOptions {
  companyId: string;
  category: string;
  // AUTO: the server reads with AI only for accounts payable and receivable uploads.
  aiMode: "AUTO" | "AI" | "NONE";
  model: string;
  additionalContext: string;
  merge: boolean;
}
