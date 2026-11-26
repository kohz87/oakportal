// Uploads are at most 25 MB. Only PDFs can be signed: the envelope service refuses other types, so they are refused here first.
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const ALLOWED_UPLOAD_TYPES: readonly string[] = ["application/pdf"];
