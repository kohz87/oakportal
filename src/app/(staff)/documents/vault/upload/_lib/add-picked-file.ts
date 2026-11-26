import { MAX_VAULT_FILE_BYTES } from "@/server/vault/vault-constants";

export type PickedFileStatus = "waiting" | "uploading" | "done" | "duplicate" | "failed";

export interface PickedFile {
  key: string;
  name: string;
  size: number;
  file: File;
  status: PickedFileStatus;
  error: string | null;
  documentId: string | null;
  // How the AI reading went, shown under the file once it is filed.
  note: string | null;
}

// A file as it appears in the list. Files over the size limit fail at once and are not sent.
export function toPickedFile(file: File, key: string): PickedFile {
  const tooLarge = file.size > MAX_VAULT_FILE_BYTES;
  return {
    key,
    name: file.name,
    size: file.size,
    file,
    status: tooLarge ? "failed" : "waiting",
    error: tooLarge ? "Larger than 25 MB, so it was not sent." : null,
    documentId: null,
    note: null,
  };
}
