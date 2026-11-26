import { readFormText } from "../../../_shared/read-form-text";

const ROWS = 5;

// The tier table from the fee template form: up to five rows of "up to", flat fee and unit price. Blank rows
// are skipped; the row without an upper limit is the last tier. Validation happens in the billing service.
export function readTieredFromForm(formData: FormData) {
  const tiers: Array<{ upTo: string | null; flatAmount: string; unitAmount: string }> = [];
  for (let index = 0; index < ROWS; index += 1) {
    const upTo = readFormText(formData, "tier" + index + "UpTo");
    const flat = readFormText(formData, "tier" + index + "Flat");
    const unit = readFormText(formData, "tier" + index + "Unit");
    if (!upTo && !flat && !unit) continue;
    tiers.push({ upTo: upTo || null, flatAmount: flat || "0", unitAmount: unit || "0" });
  }
  return {
    mode: readFormText(formData, "tierMode") || "VOLUME",
    unitLabel: readFormText(formData, "unitLabel") || "unit",
    tiers,
  };
}
