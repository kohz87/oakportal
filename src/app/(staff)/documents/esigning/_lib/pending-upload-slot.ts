// Where a dropped PDF waits in this browser tab (memory only). Use exchangePendingUpload and clearPendingUpload, not this directly.
export const pendingUploadSlot: { held: { file: File; at: number } | null } = { held: null };
