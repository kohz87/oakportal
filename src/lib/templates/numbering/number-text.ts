import type { NumberMark } from "./numbering-types";
import { NUMBER_STYLE } from "./number-styles";

// The number before a block's text, as real text, so the PDF and the Word file say the same. hanging: it stands in its own column.
export function numberText(mark: NumberMark | undefined, hanging: boolean): string {
  if (!mark?.label) return "";
  return hanging ? '<span style="' + NUMBER_STYLE + '">' + mark.label + "&nbsp;</span>" : mark.label + "&nbsp;";
}
