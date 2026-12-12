import { pendingUploadSlot } from "./pending-upload-slot";

// PDFs dropped on the e-signing list are held (in this browser tab, in memory only) until the New envelope wizard opens and
// takes them. It is short-lived on purpose: the slot survives page changes, sign-out and a workspace switch, so files nobody
// picked up must not wait for whoever opens the wizard next.
export const PENDING_UPLOAD_MAX_AGE_MS = 30_000;

// Pass files to hold them, or null to take what is held. Returns what was held before (nothing older than 30 seconds) and holds
// the new value. The wizard takes it on every mount, so held files are used at most once.
export function exchangePendingUpload(next: File[] | null, now: number = Date.now()): File[] | null {
  const previous = pendingUploadSlot.held;
  pendingUploadSlot.held = next && next.length > 0 ? { files: next, at: now } : null;
  return previous && now - previous.at <= PENDING_UPLOAD_MAX_AGE_MS ? previous.files : null;
}
