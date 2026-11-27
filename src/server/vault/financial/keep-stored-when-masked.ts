import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { FinancialValues } from "./build-financial-values";
import type { UpdateFinancialPatch } from "./financial-input-schemas";

// A save must never write the masked display text over the stored original. The screens show vendor, document number and
// line descriptions masked (S••••567A); when a submitted value is exactly the masked form of what is stored, the person did not
// change it, so the patch leaves the field out (vendor, document number) or puts the stored text back (lines). A value the
// person really typed is kept as typed.
export function keepStoredWhenMasked(current: FinancialValues, patch: UpdateFinancialPatch): UpdateFinancialPatch {
  const untouched = (typed: string | null | undefined, stored: string | null): boolean =>
    typeof typed === "string" && stored !== null && stored !== typed && maskIdText(stored) === typed;
  const next: UpdateFinancialPatch = { ...patch };
  if (untouched(patch.vendorName, current.vendorName)) delete next.vendorName;
  if (untouched(patch.documentNumber, current.documentNumber)) delete next.documentNumber;
  if (patch.lines !== undefined) {
    const free = [...current.lines];
    next.lines = patch.lines.map((line) => {
      const at = free.findIndex((stored) => untouched(line.description, stored.description));
      if (at < 0) return line;
      const [stored] = free.splice(at, 1);
      return { ...line, description: stored!.description };
    });
  }
  return next;
}
