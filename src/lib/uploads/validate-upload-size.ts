import { MAX_UPLOAD_BYTES } from "./max-upload-bytes";

// True when a file of this many bytes may be uploaded: not empty, and within the 25 MB limit.
export function validateUploadSize(bytes: number): boolean {
  return bytes > 0 && bytes <= MAX_UPLOAD_BYTES;
}
