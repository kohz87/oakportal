import { DRAFT_FILE_WHERE } from "@/server/esigning/public/draft-file-where";
import { FINAL_VALUE_WHERE } from "@/server/esigning/public/draft-value-where";

// Rows a backup leaves out of one model. Stored files that are themselves backup archives are not exported, and neither is a
// signer's saved progress on an unsigned document: its value rows and the draft pictures only they use. A file anything else
// refers to is always exported, whatever its name.
export function backupRowFilter(model: string): Record<string, unknown> {
  if (model === "EsigningDocumentFieldValue") return { ...FINAL_VALUE_WHERE };
  if (model !== "StoredFile") return {};
  return { workspaceBackups: { none: {} }, NOT: { AND: [DRAFT_FILE_WHERE, { esigningSignatureValues: { none: FINAL_VALUE_WHERE } }] } };
}
