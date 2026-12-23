import { isTag, type Element } from "domhandler";
import { CELL_SIDES, type CellLook, type CellSide, type TableLook } from "@/lib/templates/block-look/block-look-types";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { drawnLine } from "./drawn-line";
import { isWordOn } from "./is-word-on";
import { setsApart } from "./sets-apart";
import { noteShading } from "./note-shading";
import { readWordEdge, type WordEdge } from "./read-word-edge";
import type { WordCell } from "./table-rows";
import { tableColumns } from "./table-columns";

// The names Word has for a side; "start" and "end" are those of newer files.
const NAMES: Record<CellSide, readonly string[]> = { top: ["w:top"], right: ["w:right", "w:end"], bottom: ["w:bottom"], left: ["w:left", "w:start"] };
const ALIGNS: Readonly<Record<string, CellLook["align"]>> = { center: "middle", bottom: "bottom" };
// The room Word leaves beside the text of a cell when nothing in the file says otherwise, in twentieths of a point.
const ROOM: Record<CellSide, number> = { top: 0, right: 108, bottom: 0, left: 108 };

type Row = { cells: WordCell[]; element: Element };

// Gives each cell the lines, room, width and height it has in Word, and returns the place and width of the table. A cell's own settings come before the table's, those before its
// style's. isCut: its rows print in pieces, any of which may be its first or last,
// so each cell also gets the lines it has there (edge). Changes the cells it is given.
export function tableLooks(cx: Converter, table: Element, rows: readonly Row[], isCut = false): TableLook {
  const own = childNamed(table, "w:tblPr");
  const style = cx.tableStyles.get(childNamed(own, "w:tblStyle")?.attribs["w:val"] ?? "") ?? cx.tableStyles.get("");
  if (style && setsApart(style, childNamed(own, "w:tblLook"))) addNote(cx, "changed", "table-lines", "The style of this table sets some rows, columns or all of its text apart, by lines, colour, letters or place. That is gone.");
  const layers = [...(own ? [own] : []), ...(style?.properties ?? [])];
  const named = (holder: Element | undefined, names: readonly string[]) => holder?.children.filter(isTag).find((child) => names.includes(child.name));
  const first = (holder: string, names: readonly string[]) => layers.map((layer) => named(childNamed(layer, holder), names)).find((found) => found !== undefined);
  const length = (element: Element | undefined) => (element && (element.attribs["w:type"] ?? "dxa") !== "pct" && element.attribs["w:type"] !== "auto" && Number.isFinite(Number(element.attribs["w:w"])) ? Number(element.attribs["w:w"]) : null);
  const columns = tableColumns(table, rows, layers.map((layer) => childNamed(layer, "w:tblW")).find((found) => found !== undefined), cx.textWidth);
  const count = Math.max(0, ...rows.map(({ cells }) => cells.reduce((sum, cell) => sum + cell.span, 0)));
  const edgeOf = (names: readonly string[]): WordEdge | null => readWordEdge(first("w:tblBorders", names));
  const whole = { ...(Object.fromEntries(CELL_SIDES.map((side) => [side, edgeOf(NAMES[side])])) as Record<CellSide, WordEdge | null>), across: edgeOf(["w:insideH"]), down: edgeOf(["w:insideV"]) };

  rows.forEach(({ cells, element }, row) => {
    const height = childNamed(childNamed(element, "w:trPr"), "w:trHeight");
    const least = height && Number(height.attribs["w:val"]) > 0 ? roundPoints(Number(height.attribs["w:val"]) / 20) : undefined;
    const isWhole = isWordOn(childNamed(childNamed(element, "w:trPr"), "w:cantSplit"));
    let at = 0;
    for (const cell of cells) {
      const properties = childNamed(cell.element, "w:tcPr");
      const drawn = childNamed(properties, "w:tcBorders");
      const margins = childNamed(properties, "w:tcMar");
      const outer: Record<CellSide, boolean> = { top: row === 0, bottom: row === rows.length - 1, left: at === 0, right: at + cell.span >= count };
      const lineOf = (side: CellSide, isOuter: boolean) => {
        const said = named(drawn, NAMES[side]);
        return drawnLine(cx, said ? readWordEdge(said) : isOuter ? whole[side] : side === "top" || side === "bottom" ? whole.across : whole.down);
      };
      const width = columns ? columns.slice(at, at + cell.span).reduce((sum, one) => sum + one, 0) : 0;
      const sides = <V,>(of: (side: CellSide) => V) => Object.fromEntries(CELL_SIDES.map((side) => [side, of(side)])) as Record<CellSide, V>;
      noteShading(cx, childNamed(properties, "w:shd"));
      const lines = sides((side) => lineOf(side, outer[side] && !(isCut && ["top", "bottom"].includes(side))));
      const edge = { top: lineOf("top", true), bottom: lineOf("bottom", true) };
      cell.look = {
        lines,
        ...(isCut && JSON.stringify(edge) !== JSON.stringify({ top: lines.top, bottom: lines.bottom }) ? { edge } : {}),
        padding: sides((side) => Math.min(100, Math.max(0, roundPoints((length(named(margins, NAMES[side])) ?? length(first("w:tblCellMar", NAMES[side])) ?? ROOM[side]) / 20)))),
        align: ALIGNS[childNamed(properties, "w:vAlign")?.attribs["w:val"] ?? ""] ?? "top",
        ...(width >= 20 ? { width: Math.min(1200, roundPoints(width / 20)) } : {}),
        ...(isWhole ? { whole: true as const } : {}),
        exact: true as const,
        ...(least === undefined ? {} : { height: Math.min(1200, Math.max(1, least)) }),
      };
      at += cell.span;
    }
  });

  const width = columns?.reduce((sum, one) => sum + one, 0) ?? 0;
  const place = layers.map((layer) => childNamed(layer, "w:jc")?.attribs["w:val"]).find((found) => found !== undefined);
  const indent = layers.map((layer) => length(childNamed(layer, "w:tblInd"))).find((found) => found !== null);
  const room = length(first("w:tblCellMar", NAMES.left)) ?? ROOM.left;
  const spare = cx.textWidth - width;
  const left = place === "center" ? spare / 2 : place === "right" || place === "end" ? spare : indent == null ? 0 : indent - (cx.insideIndent ? room : 0);
  return { left: Math.min(500, Math.max(-100, roundPoints((width >= 200 ? left : 0) / 20))), ...(width >= 200 ? { width: Math.min(1200, roundPoints(width / 20)) } : {}) };
}
