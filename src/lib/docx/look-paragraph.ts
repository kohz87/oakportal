import { LineRuleType, TabStopType, type IParagraphOptions } from "docx";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { wordLine } from "./word-line";

const SINGLE = 240;
const TWIPS = 20;

// The spacing, indents and lines of a paragraph of its own, as Word stores them; what the look leaves out, Word takes from the page's style. ownLine: how high the font of the
// page is at single spacing, from which Word counts. moved: how far the text around it is moved in already, in twips.
export function lookParagraph(look: ParagraphLook, ownLine: number, moved: number): Pick<IParagraphOptions, "spacing" | "indent" | "border" | "tabStops" | "keepNext" | "keepLines" | "widowControl"> {
  const { before, after, line, left = 0, right, first, over, under, tabs, pages } = look;
  const twips = (pt: number) => Math.round(pt * TWIPS);
  const rules = { times: LineRuleType.AUTO, exact: LineRuleType.EXACT, least: LineRuleType.AT_LEAST } as const;
  const edge = (one: typeof under) => (one ? { ...wordLine(one), space: Math.round(one.gap) } : undefined);
  return {
    ...(pages?.includes("next") ? { keepNext: true } : {}),
    ...(pages?.includes("lines") ? { keepLines: true } : {}),
    ...(pages?.includes("loose") ? { widowControl: false } : {}),
    tabStops: tabs?.map((stop) => ({ type: TabStopType.LEFT, position: twips(stop) })),
    spacing:
      before === undefined && after === undefined && !line
        ? undefined
        : {
            ...(before === undefined ? {} : { before: twips(before) }),
            ...(after === undefined ? {} : { after: twips(after) }),
            ...(line ? { line: line.kind === "times" ? Math.round((line.value / ownLine) * SINGLE) : twips(line.value), lineRule: rules[line.kind] } : {}),
          },
    indent: {
      left: moved + twips(left),
      ...(right === undefined ? {} : { right: twips(right) }),
      ...(first === undefined ? {} : first < 0 ? { hanging: twips(-first) } : { firstLine: twips(first) }),
    },
    // Word draws one line for neighbours that have the same ones, unless it is told to draw one between them too.
    border: over || under ? { top: edge(over), bottom: edge(under), between: edge(under) } : undefined,
  };
}
