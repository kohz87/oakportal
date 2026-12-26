import { WORD_FILE_UNREAD, WORD_TEMPLATE_HINT, WORD_TEMPLATE_MISMATCH_HINT } from "./word-template-notes";

// In one short line for a list, why the file of a Word template cannot be used now.
export function wordFileHint(state: string | null): string {
  return state === "mismatch" ? WORD_TEMPLATE_MISMATCH_HINT : state === "unread" ? WORD_FILE_UNREAD : WORD_TEMPLATE_HINT;
}
