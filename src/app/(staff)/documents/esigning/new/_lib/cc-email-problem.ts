import { looksLikeEmail } from "@/lib/validation/looks-like-email";

// What is wrong with an address typed into the CC box, in words for the line under it, or null when it can be added.
export function ccEmailProblem(text: string, existing: readonly string[]): string | null {
  const address = text.trim();
  if (!address) return "Enter an email address, for example name@example.com.";
  if (!looksLikeEmail(address)) return "That does not look like an email address. Use the form name@example.com.";
  if (existing.some((item) => item.toLowerCase() === address.toLowerCase())) return "That address is already in the CC list.";
  return null;
}
