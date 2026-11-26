import { ValidationError } from "@/lib/errors";

// The one refusal for a signature image that is malformed, too large or animated.
export function pngRefusal(message = "The signature could not be read."): ValidationError {
  return new ValidationError(message, { signature: ["Draw or type your signature again."] });
}
