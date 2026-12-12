import { z } from "zod";
import { isPlausibleEmail } from "@/lib/auth/is-plausible-email";

const serverRule = z.email();
// The longest email a contact can hold.
const CONTACT_EMAIL_MAX = 200;

// Why a typed signer email is not taken, or null: too long for Contacts, or not an address the server will accept.
export function signerEmailProblem(text: string, invalid: string): string | null {
  const email = text.trim();
  if (email.length > CONTACT_EMAIL_MAX) return "Use an email of " + CONTACT_EMAIL_MAX + " characters or fewer.";
  return isPlausibleEmail(email) && serverRule.safeParse(email).success ? null : invalid;
}
