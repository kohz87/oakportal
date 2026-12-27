import { dateText } from "@/lib/labels/date-text";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";

// The letter from Generate documents that was signed for a draft agreement last, with its date; null when none was. Signing it did not activate the agreement.
export function signedLetterText(documents: readonly Pick<AgreementDocument, "title" | "signed">[]): string | null {
  const last = documents.filter(({ signed }) => signed !== null).sort((a, b) => (b.signed?.at ?? "").localeCompare(a.signed?.at ?? ""))[0];
  return last ? "“" + last.title + "” was signed" + (last.signed?.at ? " on " + dateText(last.signed.at) : "") + ". Signing it did not activate the agreement: do that here." : null;
}
