import { ValidationError } from "@/lib/errors";
import { formText } from "./form-text";

// The version of the template or partial the page showed. A save without it could overwrite a colleague's change, so it is refused.
export function readSeenVersion(from: FormData | number): number {
  const text = typeof from === "number" ? String(from) : formText(from, "seenVersion");
  if (!/^[1-9]\d{0,8}$/.test(text)) throw new ValidationError("This page is out of date. Reload it and try again.");
  return Number(text);
}
