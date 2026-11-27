import { pendingUploadSlot } from "./pending-upload-slot";

// Forgets a held file (sign-out and workspace switch).
export function clearPendingUpload(): void {
  pendingUploadSlot.held = null;
}
