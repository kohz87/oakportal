import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";

// The reason shown under a file question whose file failed the type or size check.
export const UPLOAD_REJECTED_TEXT = "Upload a PDF, PNG, JPEG, DOCX or XLSX under " + MAX_UPLOAD_BYTES / (1024 * 1024) + " MB.";
