// The rules of an information block (text, heading, FAQ): the layout flags, the background and padding (resolved per side,
// zero on every side when the block is bare and has no padding), and the FAQ toggles. A bare block has no background.
import { readEnum } from "@/lib/forms/read-json/read-enum";
import { readHexColour } from "@/lib/forms/read-json/read-hex-colour";
import { readPaddingPx } from "@/lib/forms/validation/read-padding-px";
import type { InfoRules } from "@/lib/forms/validation/field-validation";

export function readInfoRules(v: Record<string, unknown>): InfoRules {
  const bare = v.infoBareStyle === true;
  const paddingPx = readPaddingPx(v.infoPaddingPx);
  const side = (raw: unknown) => readPaddingPx(raw) ?? paddingPx;
  const top = side(v.infoPaddingTopPx);
  const right = side(v.infoPaddingRightPx);
  const bottom = side(v.infoPaddingBottomPx);
  const left = side(v.infoPaddingLeftPx);
  const noPadding = top === null && right === null && bottom === null && left === null && bare;
  const mainToggle = v.faqMainToggleEnabled === true;
  return {
    layoutBreakBefore: v.layoutBreakBefore === true,
    infoInlineCard: v.infoInlineCard === true,
    infoBareStyle: bare,
    infoStopsProgress: v.infoStopsProgress === true,
    infoShowInPdf: v.infoShowInPdf === true,
    infoBackgroundColor: bare ? null : readHexColour(v.infoBackgroundColor),
    infoPaddingPx: paddingPx,
    infoPaddingTopPx: noPadding ? 0 : top,
    infoPaddingRightPx: noPadding ? 0 : right,
    infoPaddingBottomPx: noPadding ? 0 : bottom,
    infoPaddingLeftPx: noPadding ? 0 : left,
    faqDefaultState: readEnum(v.faqDefaultState, ["collapsed", "expanded", "first_expanded"] as const, "collapsed"),
    faqSearchEnabled: v.faqSearchEnabled !== false,
    faqMainToggleEnabled: mainToggle,
    faqMainDefaultExpanded: !mainToggle || v.faqMainDefaultExpanded === true,
  };
}
