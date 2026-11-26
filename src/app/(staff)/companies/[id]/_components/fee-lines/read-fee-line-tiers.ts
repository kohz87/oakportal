import { readFormText } from "../../../../_shared/read-form-text";

const MIN_ROWS = 5;
const MAX_ROWS = 20;

// The tier table of the fee line form. The form shows at least five rows and as many as the line already has (up to twenty),
// and says how many in the hidden tierRows field, so a line with more than five tiers is not cut short when it is changed.
// Blank rows are skipped; validation happens in the billing service.
export function readFeeLineTiers(formData: FormData) {
  const asked = Number(readFormText(formData, "tierRows")) || MIN_ROWS;
  const rows = Math.min(Math.max(asked, MIN_ROWS), MAX_ROWS);
  const tiers: Array<{ upTo: string | null; flatAmount: string; unitAmount: string }> = [];
  for (let index = 0; index < rows; index += 1) {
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

export const FEE_LINE_TIER_MIN_ROWS = MIN_ROWS;
export const FEE_LINE_TIER_MAX_ROWS = MAX_ROWS;
