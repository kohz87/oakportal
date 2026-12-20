import { tintOfColour } from "@/lib/forms/tint-of-colour";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldTooltip } from "./public-form-view";
import { toRichContent } from "./to-rich-content";

// The help text as a tooltip. Shown only when the question's tooltip is on (Oakcloud's isTooltipEnabled): a missing or
// off value means no tooltip, and so does help text that is blank.
export function readFieldTooltip(row: { helpText: string | null; validation: unknown }): FieldTooltip | null {
  const rules = readFieldValidation(row.validation);
  if (rules.tooltipEnabled !== true) return null;
  const content = toRichContent(row.helpText);
  if (content === null) return null;
  return {
    content,
    mode: rules.tooltipMode === "inline" ? "click" : "hover",
    tint: tintOfColour(rules.tooltipInfoBackgroundColor) ?? "grey",
  };
}
