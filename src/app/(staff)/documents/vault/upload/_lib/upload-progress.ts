import type { PickedFileStatus } from "./add-picked-file";

// Bar width for a file row: 0 while waiting or failed, half while the server works, full once it is filed.
export function uploadProgress(status: PickedFileStatus): number {
  if (status === "uploading") return 50;
  if (status === "done" || status === "duplicate") return 100;
  return 0;
}
