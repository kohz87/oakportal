// What the BizFile upload form gets back from its server action. Errors are short sentences, never stack traces.
export type BizfileUploadState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors: Record<string, string[]> }
  | { status: "notConfigured"; documentId: string; needsDefault?: true }
  | { status: "failed"; documentId: string; error: string }
  | { status: "exists"; documentId: string; companyId: string; companyName: string }
  | { status: "waiting"; documentId: string; proposalId: string };

export const IDLE_BIZFILE_STATE: BizfileUploadState = { status: "idle" };
