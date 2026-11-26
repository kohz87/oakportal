import type { FileRule } from "../engine/types";

// Page images and derived files are copied with their bytes (D-16). A page without its image is kept without one.
export const PAGE_IMAGE_RULE: FileRule = { to: "imageFileId", key: "storageKey", name: "storageKey", mimeDefault: "image/png", required: false };
export const DERIVED_FILE_RULE: FileRule = { to: "fileId", key: "storageKey", name: "storageKey", mime: "mimeType", mimeDefault: "application/octet-stream", required: true };
