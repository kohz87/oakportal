import { SIGNATURE_IMAGE_MAX_CHARACTERS } from "@/lib/forms/signature-image";
import { answerLengthLimit } from "@/server/forms/answer-length-limit";

const CHOICE_TYPES = new Set(["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"]);
// A choice or its nested pick is matched against the stored wording (an imported label up to 5,000), so it is read one over that.
export const CHOICE_CLIP_LIMIT = 5001;
// The Other text of a choice: its box stops at 5,000 characters.
export const DETAIL_CLIP_LIMIT = 5000;

// The most characters read from a posted answer before validation. One over the real limit, so an over-long answer
// reaches validation and is refused, never silently cut. A signature may be a whole drawn image.
export function answerClipLimit(field: Parameters<typeof answerLengthLimit>[0]): number {
  if (field.type === "SIGNATURE") return SIGNATURE_IMAGE_MAX_CHARACTERS;
  if (CHOICE_TYPES.has(field.type)) return CHOICE_CLIP_LIMIT;
  return answerLengthLimit(field) + 1;
}
