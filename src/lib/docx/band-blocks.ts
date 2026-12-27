import { Paragraph, Table, TableBorders, TableCell, TableLayoutType, TableRow, WidthType, convertMillimetersToTwip, LineRuleType } from "docx";
import { htmlBlocks } from "./html-blocks";
import { newBlockContext } from "./new-block-context";
import type { MarginsMm } from "./page-setup";
import type { ListRegistry } from "./types";

const TALLEST_IMAGE_PX = 60;

// A letterhead band for the page header or footer of a Word file, as wide as between the workspace's margins (bandWidthTwips). When the text has margins of its own (text), the band stays where the
// workspace has it: it stands in a table without lines, as Word knows no other way to set a header apart from the text. font: the name of its font, null for that of the text.
export function bandBlocks(html: string, bandWidthTwips: number, registry: ListRegistry, margins: MarginsMm, text: MarginsMm | null, font: string | null): (Paragraph | Table)[] {
  if (html.trim() === "") return [];
  const blocks = htmlBlocks(html, { ...newBlockContext(bandWidthTwips, registry, TALLEST_IMAGE_PX), style: font ? { font } : {} });
  if (!text || (text.left === margins.left && text.right === margins.right)) return blocks;
  const none = { top: 0, bottom: 0, left: 0, right: 0 };
  const table = new Table({
    width: { size: bandWidthTwips, type: WidthType.DXA },
    indent: { size: convertMillimetersToTwip(margins.left) - convertMillimetersToTwip(text.left), type: WidthType.DXA },
    columnWidths: [bandWidthTwips],
    layout: TableLayoutType.FIXED,
    borders: TableBorders.NONE,
    margins: none,
    rows: [new TableRow({ children: [new TableCell({ margins: none, width: { size: bandWidthTwips, type: WidthType.DXA }, children: blocks.at(-1) instanceof Paragraph ? blocks : [...blocks, new Paragraph({})] })] })],
  });
  return [table, new Paragraph({ run: { size: 2 }, spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT } })];
}
