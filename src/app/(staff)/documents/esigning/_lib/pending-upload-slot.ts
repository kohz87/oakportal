// Where dropped PDFs wait in this browser tab (memory only). Use exchangePendingUpload and clearPendingUpload, not this directly.
export const pendingUploadSlot: { held: { files: File[]; at: number } | null } = { held: null };
