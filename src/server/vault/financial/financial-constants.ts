// Shared limits and messages for the financial reading of vault documents.
export const FINANCIAL_PURPOSE = "vault-financial-extraction";
export const FINANCIAL_PROMPT_VERSION = "vault-financial-v1";
// Two amounts within this many cents count as equal (rounding of quantity times unit price).
export const LINE_TOLERANCE_CENTS = BigInt(1);
export const MAX_LINES = 200;
export const MAX_MERGE_FILES = 20;
// Merge safety limits. Images are decoded in full by the PDF library, so the pixel counts bound the memory a merge can use.
export const MAX_IMAGE_PIXELS = 40_000_000;
export const MAX_BATCH_PIXELS = 200_000_000;
export const MAX_MERGE_PAGES = 300;
export const MERGE_TIMEOUT_MS = 60_000;
export const MERGE_MEMORY_MB = 768;
// The upload form body is limited to 30 MB; a merge sends every file in one request, so the files together stay under this.
export const MAX_MERGE_BATCH_BYTES = 28 * 1024 * 1024;
export const MAX_CONTEXT_CHARS = 2000;
export const NO_TEXT_MESSAGE = "No text could be read from this file. Scanned images are not read yet; enter the details by hand.";
export const BAD_REPLY_MESSAGE = "The AI reply could not be read as financial details. Try again.";
export const REQUEST_FAILED_MESSAGE = "The AI request failed. Try again in a few minutes.";
