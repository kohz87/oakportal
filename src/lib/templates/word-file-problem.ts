import { WORD_FILE_UNREAD, WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "./word-template-notes";

// Why a Word template cannot be used, by what is known of its file; null when the file is ready.
export function wordFileProblem(state: "ready" | "missing" | "mismatch" | "unread"): string | null {
  return state === "ready" ? null : state === "missing" ? WORD_TEMPLATE_REFUSAL : state === "mismatch" ? WORD_TEMPLATE_MISMATCH : WORD_FILE_UNREAD;
}
