import { escapeLike } from "@/lib/db/escape-like";

// The Company search of the envelope list: the envelope's company name contains the typed text, in any case. Only the company
// name is searched (not the title or the recipients), and an envelope with no company never matches. Null when nothing was typed.
export function buildEnvelopeCompanyWhere(
  companyName: string | null | undefined,
): { company: { is: { name: { contains: string; mode: "insensitive" } } } } | null {
  const text = companyName?.trim();
  if (!text) return null;
  return { company: { is: { name: { contains: escapeLike(text), mode: "insensitive" } } } };
}
