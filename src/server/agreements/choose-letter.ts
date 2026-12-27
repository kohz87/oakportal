import { onlyLetter } from "@/lib/agreements/only-letter";
import { ValidationError } from "@/lib/errors";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import type { AgreementView } from "./to-agreement-view";

// Which document goes for signing as an agreement's letter, by its id: the one the person chose, else the one that goes without a question (onlyLetter). Otherwise the person has to say.
export function chooseLetter(view: Pick<AgreementView, "generatedDocumentId" | "letterReady" | "letterHasText">, documents: readonly AgreementDocument[], chosen?: string): string {
  if (chosen && [view.generatedDocumentId, ...documents.map(({ id }) => id)].includes(chosen)) return chosen;
  const only = onlyLetter(view, documents);
  if (only === null) throw new ValidationError("There are documents made for this agreement. Choose what is to be signed. Load the page again if you can't see them.");
  return only;
}
