import { uploadVaultFileAction } from "../../actions/upload-vault-file-action";
import type { PickedFile, PickedFileStatus } from "./add-picked-file";
import { buildUploadForm } from "./build-upload-form";
import type { UploadOptions } from "./upload-options";

export interface UploadPatch {
  status: PickedFileStatus;
  error?: string | null;
  documentId?: string | null;
  note?: string | null;
}

// Sends the waiting files, so each row shows its own state. Files go one at a time; with merge on they go together and
// become one document. Failures stay on their rows.
export async function runUploadQueue(
  files: PickedFile[],
  options: UploadOptions,
  onChange: (key: string, patch: UploadPatch) => void,
): Promise<void> {
  const waiting = files.filter((item) => item.status === "waiting");
  const batches = options.merge && waiting.length > 1 ? [waiting] : waiting.map((item) => [item]);
  for (const batch of batches) {
    for (const item of batch) onChange(item.key, { status: "uploading" });
    try {
      const result = await uploadVaultFileAction(buildUploadForm(batch, options));
      for (const item of batch) {
        onChange(
          item.key,
          result.ok
            ? { status: result.duplicateOfId ? "duplicate" : "done", documentId: result.documentId, error: null, note: result.note ?? null }
            : { status: "failed", error: result.error },
        );
      }
    } catch {
      for (const item of batch) onChange(item.key, { status: "failed", error: "The upload did not finish. Try again." });
    }
  }
}
