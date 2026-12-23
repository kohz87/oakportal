import { CELL_SIDES, type BlockLook, type DrawnLine, type ParagraphLine } from "./block-look-types";

// A look in the one line that a printed page carries of it (look-style.ts): "paragraph before=6 under=single_0.5_1".
export function writeLookMarker({ kind, look }: BlockLook): string {
  const lineText = (line: DrawnLine | ParagraphLine | null) => (line ? [line.style, line.size, ...("gap" in line ? [line.gap] : [])].join("_") : "none");
  const parts: [string, string | number | undefined][] =
    kind === "table"
      ? [["left", look.left], ["width", look.width], ["seam", look.seam]]
      : kind === "cell"
        ? [...CELL_SIDES.map((side): [string, string] => [side, lineText(look.lines[side])]), ["padding", CELL_SIDES.map((side) => look.padding[side]).join("_")], ["align", look.align], ["width", look.width], ["height", look.height]]
        : [
            ["before", look.before], ["after", look.after], ["line", look.line && look.line.kind + "_" + look.line.value],
            ["left", look.left], ["right", look.right], ["first", look.first],
            ["over", look.over && lineText(look.over)], ["under", look.under && lineText(look.under)],
          ];
  return [kind, ...parts.flatMap(([name, value]) => (value === undefined ? [] : [name + "=" + value]))].join(" ");
}
