import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// True when two question texts read the same: spaces and capitals do not make another question. An ID number in a text counts as its mask,
// because the stored wording is read masked.
export function sameWording(a: string | null, b: string | null): boolean {
  const norm = (text: string | null) => maskIdText(text ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  return norm(a) === norm(b);
}
