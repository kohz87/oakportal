import { SIGNATURE_IMAGE_MAX_CHARACTERS, readSignatureImage } from "@/lib/forms/signature-image";
import { answerInputName } from "./answer-input-name";
import { clipAnswer } from "./clip-answer";

// Longest posted picture the server keeps: a 512 KB PNG as base64 is about 700,000 characters. Longer is dropped, never cut.
export const POSTED_SIGNATURE_MAX_CHARACTERS = 760_000;

// The signature of a signature question: the typed name when there is one, else the drawn or uploaded picture. A picture
// that is too long or not a picture reads as blank, so the validator asks for it again.
export function readPostedSignature(form: FormData, key: string): string {
  const typed = form.get(answerInputName(key));
  if (typeof typed === "string" && clipAnswer(typed, 200) !== "") return clipAnswer(typed, 200);
  const image = form.get("signature-image:" + key);
  if (typeof image !== "string" || image.length > POSTED_SIGNATURE_MAX_CHARACTERS) return "";
  if (image.length > SIGNATURE_IMAGE_MAX_CHARACTERS) return "";
  return readSignatureImage(image) ? image : "";
}
