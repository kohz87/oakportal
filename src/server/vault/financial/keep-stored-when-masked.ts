import type { FinancialValues } from "./build-financial-values";
import type { UpdateFinancialPatch } from "./financial-input-schemas";
import { restoreMaskedIdNumbers } from "./restore-masked-id-numbers";

// A save must never write the masked display text over the stored original. The screens show vendor, document number and
// line descriptions masked (S••••567A). Every masked token inside a submitted value is swapped back for the stored original it
// stands for, so an edit around the number keeps the number; a field that comes out as stored is left out of the patch (vendor,
// document number). A line is matched to its stored line by id, never by how it looks masked. A token that cannot be mapped back
// unambiguously refuses the save (ValidationError: "Retype the ID number in full"). A value the person really typed is kept as typed.
export function keepStoredWhenMasked(current: FinancialValues, patch: UpdateFinancialPatch): UpdateFinancialPatch {
  const next: UpdateFinancialPatch = { ...patch };
  if (typeof patch.vendorName === "string") {
    const restored = restoreMaskedIdNumbers(patch.vendorName, current.vendorName);
    if (restored === current.vendorName) delete next.vendorName;
    else next.vendorName = restored;
  }
  if (typeof patch.documentNumber === "string") {
    const restored = restoreMaskedIdNumbers(patch.documentNumber, current.documentNumber);
    if (restored === current.documentNumber) delete next.documentNumber;
    else next.documentNumber = restored;
  }
  if (patch.lines !== undefined) {
    next.lines = patch.lines.map((line) => {
      const stored = line.id === undefined ? undefined : current.lines.find((candidate) => candidate.id === line.id);
      return { ...line, description: restoreMaskedIdNumbers(line.description, stored?.description ?? null) };
    });
  }
  return next;
}
