import { CELL_SIDES, type BlockLook, type DrawnLine } from "./block-look-types";

// Chrome prints no line thinner than this.
const THINNEST_PT = 0.75;

// The CSS a look prints with, property by property. Lines are black, as Word draws them. Word gives a double line the width of one of its strokes, CSS that of both and
// the gap between them.
export function lookCss({ kind, look }: BlockLook): [string, string][] {
  const drawn = (line: DrawnLine | null) => (line ? line.size * (line.style === "double" ? 3 : 1) + "pt " + (line.style === "single" ? "solid" : line.style) + " #000" : "none");
  if (kind === "table") return [["width", look.width === undefined ? "100%" : look.width + "pt"], ["margin-left", look.left + "pt"], ["margin-bottom", "0"], ...(look.seam ? [["margin-top", -Math.max(THINNEST_PT, look.seam) + "pt"] as [string, string]] : [])];
  if (kind === "cell") {
    return [
      ...CELL_SIDES.map((side): [string, string] => ["border-" + side, drawn(look.lines[side])]),
      ["padding", CELL_SIDES.map((side) => look.padding[side] + "pt").join(" ")],
      ["vertical-align", look.align],
      ...(look.width === undefined ? [] : [["width", look.width + "pt"], ["box-sizing", "border-box"]] as [string, string][]),
      ...(look.height === undefined ? [] : [["height", look.height + "pt"]] as [string, string][]),
      // A heading cell prints as its words are set.
      ["font-weight", "normal"],
      ["text-align", "left"],
    ];
  }
  const { before, after, line, left, right, first, over, under } = look;
  const length = (name: string, value: number | undefined): [string, string][] => (value === undefined ? [] : [[name, value + "pt"]]);
  return [
    ...length("margin-top", before),
    ...length("margin-bottom", after),
    ...(line ? [["line-height", line.value + (line.kind === "times" ? "" : "pt")] as [string, string]] : []),
    ...length("margin-left", left),
    ...length("margin-right", right),
    ...length("text-indent", first),
    ...(over ? [["border-top", drawn(over)], ["padding-top", over.gap + "pt"]] as [string, string][] : []),
    ...(under ? [["border-bottom", drawn(under)], ["padding-bottom", under.gap + "pt"]] as [string, string][] : []),
  ];
}
