import { uploadVaultFileAction } from "../../actions/upload-vault-file-action";
import type { PickedFile, PickedFileStatus } from "./add-picked-file";

export interface UploadPatch {
  status: PickedFileStatus;
  error?: string | null;
  documentId?: string | null;
}

// Sends the waiting files one at a time, so each row shows its own state. Failures stay on their row.
export async function runUploadQueue(
  files: PickedFile[],
  options: { companyId: string; category: string },
  onChange: (key: string, patch: UploadPatch) => void,
): Promise<void> {
  for (const item of files) {
    if (item.status !== "waiting") continue;
    onChange(item.key, { status: "uploading" });
    const data = new FormData();
    data.set("file", item.file);
    data.set("companyId", options.companyId);
    data.set("category", options.category);
    try {
      const result = await uploadVaultFileAction(data);
      if (result.ok) {
        onChange(item.key, {
          status: result.duplicateOfId ? "duplicate" : "done",
          documentId: result.documentId,
          error: null,
        });
      } else {
        onChange(item.key, { status: "failed", error: result.error });
      }
    } catch {
      onChange(item.key, { status: "failed", error: "The upload did not finish. Try again." });
    }
  }
}
