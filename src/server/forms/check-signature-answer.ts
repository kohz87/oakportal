import { ValidationError } from "@/lib/errors";
import { decodeSignaturePng, MAX_SIGNATURE_BYTES } from "@/server/esigning/public/decode-signature-png";
import { normaliseSignaturePng } from "@/server/esigning/public/normalise-signature-png";
import { rejectBlankSignature } from "@/server/esigning/public/reject-blank-signature";
import type { FieldAnswerResult } from "./validate-field-answer";

const PNG_PREFIX = "data:image/png;base64,";
const TYPED_LIMIT = 200;
const AGAIN = "Draw, type or upload your signature again.";
// The longest base64 text a PNG within the size cap can have.
const MAX_DATA_URL_CHARACTERS = Math.ceil((MAX_SIGNATURE_BYTES * 4) / 3) + PNG_PREFIX.length + 4;

// Checks a signature answer. Text that is not a data URL is a typed name (trimmed, at most 200 characters). A data URL must be a
// PNG within the size cap; it is re-encoded as a clean PNG and refused when it is blank. Anything else is refused.
export function checkSignatureAnswer(text: string, isRequired: boolean): FieldAnswerResult {
  const value = text.trim();
  if (value === "") return { value: null, error: isRequired ? "Sign to continue." : null };
  if (!value.startsWith("data:")) {
    if (value.length > TYPED_LIMIT) return { value: null, error: "Keep your name to 200 characters or fewer." };
    return { value, error: null };
  }
  if (!value.startsWith(PNG_PREFIX) || value.length > MAX_DATA_URL_CHARACTERS) return { value: null, error: AGAIN };
  try {
    const clean = normaliseSignaturePng(decodeSignaturePng(value));
    rejectBlankSignature(clean);
    return { value: PNG_PREFIX + Buffer.from(clean).toString("base64"), error: null };
  } catch (err) {
    if (err instanceof ValidationError) return { value: null, error: AGAIN };
    throw err;
  }
}
