import { TAB_STEP_PT } from "@/lib/templates/tabs/tab-step";
import { roundPoints } from "./round-points";
import { CELL_SIDES, LIST_BRACKETS, LIST_MARKS, type BlockLook, type DrawnLine } from "./block-look-types";

// Chrome prints no line thinner than this.
const THINNEST_PT = 0.75;

// The CSS a look prints with, property by property. Lines are black, as Word draws them. Word gives a double line the width of one of its strokes, CSS that of both and
// the gap between them.
export function lookCss({ kind, look }: BlockLook): [string, string][] {
  const drawn = (line: DrawnLine | null) => (line ? line.size * (line.style === "double" ? 3 : 1) + "pt " + (line.style === "single" ? "solid" : line.style) + " #000" : "none");
  // Word measures the room beside the words from the middle of a line, a browser from its edge.
  const inside = (line: DrawnLine | null) => (line ? Math.max(THINNEST_PT, line.size * (line.style === "double" ? 3 : 1)) / 2 : 0);
  // Chrome prints whole pixels only, three quarters of a point each, and at least one.
  const thick = (line: DrawnLine | null) => (line ? line.size * (line.style === "double" ? 3 : 1) : 0);
  const surplus = (line: DrawnLine | null) => (line ? Math.max(THINNEST_PT, Math.floor(thick(line) / THINNEST_PT) * THINNEST_PT) - thick(line) : 0);
  if (kind === "table") return [["width", look.width === undefined ? "100%" : look.width + "pt"], ["margin-left", look.left + "pt"], ["margin-bottom", "0"], ...(look.seam ? [["margin-top", -Math.max(THINNEST_PT, look.seam) + "pt"] as [string, string]] : [])];
  if (kind === "cell") {
    // Half of the line above and of the one below are in the row. over: how much thicker they print than they are, or thinner.
    const over = look.exact ? (surplus(look.lines.top) + surplus(look.lines.bottom)) / 2 : 0;
    const room = { ...look.padding, bottom: look.padding.bottom + Math.max(0, -over) };
    return [
      ...CELL_SIDES.map((side): [string, string] => ["border-" + side, drawn(look.lines[side])]),
      ["padding", CELL_SIDES.map((side) => (side === "left" || side === "right" ? roundPoints(Math.max(0, room[side] - inside(look.lines[side]))) : room[side]) + "pt").join(" ")],
      ["vertical-align", look.align],
      ...(look.width === undefined ? [] : [["width", look.width + "pt"], ["box-sizing", "border-box"]] as [string, string][]),
      ...(look.height === undefined ? [] : [["height", look.height + (look.exact ? (thick(look.lines.top) + thick(look.lines.bottom)) / 2 : 0) + "pt"]] as [string, string][]),
      // Taken off under its text by a rule of the page (cell-page-css.ts).
      ...(look.exact ? [["overflow-wrap", "anywhere"], ["--oak-over", Math.max(0, over) + "pt"]] as [string, string][] : []),
      ...(look.whole ? [["break-inside", "avoid"] as [string, string]] : []),
      // A heading cell prints as its words are set.
      ["font-weight", "normal"],
      ["text-align", "left"],
    ];
  }
  if (kind === "tab") return [["display", "inline-block"], ["width", TAB_STEP_PT + "pt"]];
  if (kind === "list") {
    const { after, left, hang, mark, form } = look;
    return [
      ...(after === undefined ? [] : [["margin-bottom", after + "pt"]] as [string, string][]),
      // The bullet or number is drawn by a rule of the page (list-page-css.ts), as no style of an element can place it.
      ...(left === undefined ? [] : [["padding-left", left + "pt"], ["list-style", "none"], ["--oak-hang", hang + "pt"], ...(mark ? [["--oak-mark", "'" + LIST_MARKS[mark] + "'"]] : []), ...(form ? [["--oak-numbers", form.numbers], ["--oak-open", "'" + LIST_BRACKETS[form.around][0] + "'"], ["--oak-close", "'" + LIST_BRACKETS[form.around][1] + "'"]] : [])] as [string, string][]),
    ];
  }
  const { before, after, line, left, right, first, over, under, pages } = look;
  // The line over or under a paragraph whose first line stands out begins where that does, as in Word.
  const out = (over || under) && first !== undefined && first < 0 ? first : 0;
  const length = (name: string, value: number | undefined): [string, string][] => (value === undefined ? [] : [[name, value + "pt"]]);
  return [
    ...(pages?.includes("next") ? [["break-after", "avoid"] as [string, string]] : []),
    ...(pages?.includes("lines") ? [["break-inside", "avoid"] as [string, string]] : []),
    ...(pages?.includes("loose") ? [["orphans", "1"], ["widows", "1"]] as [string, string][] : []),
    ...length("margin-top", before),
    ...length("margin-bottom", after),
    ...(line ? [["line-height", line.value + (line.kind === "times" ? "" : "pt")] as [string, string]] : []),
    ...length("margin-left", out < 0 ? roundPoints((left ?? 0) + out) : left),
    ...length("margin-right", right),
    ...length("text-indent", first),
    ...(out < 0 ? length("padding-left", -out) : []),
    ...(over ? [["border-top", drawn(over)], ["padding-top", over.gap + "pt"]] as [string, string][] : []),
    ...(under ? [["border-bottom", drawn(under)], ["padding-bottom", under.gap + "pt"]] as [string, string][] : []),
  ];
}
