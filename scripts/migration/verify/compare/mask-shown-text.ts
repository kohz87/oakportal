import { NRIC_SHAPE } from "../../migrate/transform/nric-pattern";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const NRIC = new RegExp(NRIC_SHAPE.source, "gi");
export const SHOWN_TEXT_LIMIT = 120;

// The text --show-masked prints for a value: emails keep their first letter and domain (j***@domain), ID-number shapes keep
// the first letter, the last three digits and the check letter (S****567A), then the text is cut to 120 characters.
export function maskShownText(text: string): string {
  const masked = text
    .replace(EMAIL, (email) => email.charAt(0) + "***" + email.slice(email.lastIndexOf("@")))
    .replace(NRIC, (id) => id.charAt(0) + "****" + id.slice(5));
  return masked.length > SHOWN_TEXT_LIMIT ? masked.slice(0, SHOWN_TEXT_LIMIT) + "..." : masked;
}
