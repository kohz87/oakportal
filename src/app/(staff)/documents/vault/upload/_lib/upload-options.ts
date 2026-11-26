// The choices made on the upload screen, sent with each file.
export interface UploadOptions {
  companyId: string;
  category: string;
  aiMode: "AI" | "NONE";
  model: string;
  additionalContext: string;
  merge: boolean;
}
