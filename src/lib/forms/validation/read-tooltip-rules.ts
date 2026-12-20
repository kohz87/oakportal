// The tooltip rules of a field: the switch, the hover or inline mode, the background colour and the four padding sides
// (8, 12, 8 and 12 pixels when missing or out of range).
import { readEnum } from "@/lib/forms/read-json/read-enum";
import { readHexColour } from "@/lib/forms/read-json/read-hex-colour";
import { readPaddingPx } from "@/lib/forms/validation/read-padding-px";
import type { TooltipRules } from "@/lib/forms/validation/field-validation";

export function readTooltipRules(v: Record<string, unknown>): TooltipRules {
  return {
    tooltipEnabled: v.tooltipEnabled === true,
    tooltipMode: readEnum(v.tooltipMode, ["hover", "inline"] as const, "hover"),
    tooltipInfoBackgroundColor: readHexColour(v.tooltipInfoBackgroundColor),
    tooltipInfoPaddingTopPx: readPaddingPx(v.tooltipInfoPaddingTopPx) ?? 8,
    tooltipInfoPaddingRightPx: readPaddingPx(v.tooltipInfoPaddingRightPx) ?? 12,
    tooltipInfoPaddingBottomPx: readPaddingPx(v.tooltipInfoPaddingBottomPx) ?? 8,
    tooltipInfoPaddingLeftPx: readPaddingPx(v.tooltipInfoPaddingLeftPx) ?? 12,
  };
}
