// One line for each page of each document where fields overlap, in document then page order, for the warnings on step 3 and 5.
import { overlappingFields } from "./overlapping-fields";
import { stripExtension } from "./strip-extension";
import type { WizardDocument, WizardField } from "./wizard-types";

export function overlapNotes(
  documents: readonly WizardDocument[],
  fields: readonly WizardField[],
): { documentIndex: number; page: number; message: string }[] {
  const overlapping = overlappingFields(fields);
  return documents.flatMap((document, documentIndex) => {
    const pages = [
      ...new Set(
        fields
          .filter((field) => field.documentId === document.envelopeDocumentId && overlapping.has(field.key))
          .map((field) => field.page),
      ),
    ].sort((a, b) => a - b);
    return pages.map((page) => ({
      documentIndex,
      page,
      message: stripExtension(document.name) + ", page " + page + ": some fields overlap.",
    }));
  });
}
