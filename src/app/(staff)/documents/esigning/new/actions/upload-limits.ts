// Uploads are at most 25 MB (one shared limit, src/lib/uploads). Only PDFs can be signed: the envelope service refuses other types, so they are refused here first.
export { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";

export const ALLOWED_UPLOAD_TYPES: readonly string[] = ["application/pdf"];
