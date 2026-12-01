import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { formatDate } from "@/lib/time/format";
import { isCodeFileName } from "./is-code-file-name";
import { isStandInEnvelopeTitle, PLACEHOLDER_ENVELOPE_TITLE } from "./is-stand-in-envelope-title";
import { shortCompanyName } from "./short-company-name";

export interface ReadableEnvelopeTitleInput {
  title: string;
  /** The envelope's document names, first one first. */
  documentNames: readonly string[];
  companyName: string | null;
  createdAt: Date;
}

const EXTENSION = /\.(pdf|docx?|xlsx?|png|jpe?g)$/i;
// The title a screen shows for an envelope. A normal title stays as it is. A title that is only a code (an ID such as
// "39fa0ed3-334c-...") or the "New envelope" placeholder reads as its first document's name ("Loan agreement and 2 more"), with any ID number
// in that name masked (S••••567A). With no usable document, a code reads as "Envelope · Kopi Lane Holdings · 1 Dec 2026" and the placeholder
// stays as it is. The stored title is not changed, and signers still see the stored one.
export function readableEnvelopeTitle(input: ReadableEnvelopeTitleInput): string {
  if (!isStandInEnvelopeTitle(input.title)) return input.title;
  const names = input.documentNames.map((name) => name.replace(EXTENSION, "").trim());
  const first = names.find((name) => name !== "" && !isCodeFileName(name));
  if (first) {
    const extra = names.length - 1;
    return maskIdText(first) + (extra > 0 ? " and " + extra + " more" : "");
  }
  if (input.title.trim() === PLACEHOLDER_ENVELOPE_TITLE) return input.title;
  const parts = ["Envelope", input.companyName ? shortCompanyName(input.companyName) : null, formatDate(input.createdAt)];
  return parts.filter((part): part is string => part !== null).join(" · ");
}
