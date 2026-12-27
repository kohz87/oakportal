import { ValidationError } from "@/lib/errors";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import type { AgreementView } from "./to-agreement-view";

// Which document goes for signing as an agreement's letter, by its id: the one the person chose, else the only one that counts as its letter (its own, or one made from the same template), else its own when nothing was made for it. Otherwise the person has to say.
export function chooseLetter(view: Pick<AgreementView, "generatedDocumentId" | "letterReady" | "letterHasText">, documents: readonly AgreementDocument[], chosen?: string): string {
  if (chosen && [view.generatedDocumentId, ...documents.map(({ id }) => id)].includes(chosen)) return chosen;
  const counted = [...(view.letterReady || view.letterHasText ? [view.generatedDocumentId] : []), ...documents.filter(({ isLetter }) => isLetter).map(({ id }) => id)];
  if (counted.length === 1) return counted[0]!;
  if (documents.length === 0) return view.generatedDocumentId;
  throw new ValidationError("There are documents made for this agreement. Choose what is to be signed. Load the page again if you can't see them.");
}
