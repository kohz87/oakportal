// Shared limits and messages for the financial reading of vault documents.
export const FINANCIAL_PURPOSE = "vault-financial-extraction";
export const FINANCIAL_PROMPT_VERSION = "vault-financial-v1";
// Two amounts within this many cents count as equal (rounding of quantity times unit price).
export const LINE_TOLERANCE_CENTS = BigInt(1);
export const MAX_LINES = 200;
export const MAX_MERGE_FILES = 20;
export const MAX_CONTEXT_CHARS = 2000;
export const NO_TEXT_MESSAGE = "No text could be read from this file. Scanned images are not read yet; enter the details by hand.";
export const BAD_REPLY_MESSAGE = "The AI reply could not be read as financial details. Try again.";
export const REQUEST_FAILED_MESSAGE = "The AI request failed. Try again in a few minutes.";
