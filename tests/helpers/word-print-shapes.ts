import type { PrintBody } from "./word-print-bodies";
import { wordSample } from "./word-sample";

// More made-up Word files that must print in Oakportal as they do in Word, each with a shape seen in a template that printed differently: numbers with places of their own, rows of tables over pages, lines through text, coloured words.
export function wordPrintShapes(): Readonly<Record<string, PrintBody>> {
  const W = wordSample();
  const LONG = "ZZ AVAILABLE words that most of this Document is made of, To go on for long enough to take more than one line of the page, so that where lines break is seen too. ";
  const TAB = "<w:r><w:tab/></w:r>";
  const START = W.text("ZZ start");
  const END = W.text("ZZ end");
  const spaced = (before: number, after: number) => '<w:spacing w:before="' + before + '" w:after="' + after + '"/>';
  const numbered = (list: number) => '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + list + '"/></w:numPr>';
  const level = (format: string, text: string, left: number, hanging: number) => '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="' + format + '"/><w:lvlText w:val="' + text + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + left + '" w:hanging="' + hanging + '"/></w:pPr></w:lvl>';
  const NUMBERING =
    [level("lowerLetter", "(%1)", 720, 360), level("decimal", "%1.", 720, 720), level("decimal", "%1)", 720, 720)].map((one, index) => '<w:abstractNum w:abstractNumId="' + index + '"><w:multiLevelType w:val="hybridMultilevel"/>' + one + "</w:abstractNum>").join("") +
    [1, 2, 3].map((one) => '<w:num w:numId="' + one + '"><w:abstractNumId w:val="' + (one - 1) + '"/></w:num>').join("");

  const cell = (width: number, content: string, more = "") => '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + more + "</w:tcPr>" + content + "</w:tc>";
  const lines = (size: number) => "<w:tblBorders>" + ["top", "left", "bottom", "right", "insideH", "insideV"].map((side) => "<w:" + side + ' w:val="single" w:sz="' + size + '"/>').join("") + "</w:tblBorders>";
  const table = (grid: number[], rows: string, more = lines(4)) =>
    '<w:tbl><w:tblPr><w:tblW w:w="' + grid.reduce((sum, one) => sum + one, 0) + '" w:type="dxa"/>' + more + "</w:tblPr><w:tblGrid>" + grid.map((one) => '<w:gridCol w:w="' + one + '"/>').join("") + "</w:tblGrid>" + rows + "</w:tbl>";
  const many = (size: number, row = "") => START + table([3000, 6026], Array.from({ length: 24 }, (_, at) => W.row([cell(3000, W.text("ZZ row " + at)), cell(6026, W.text("ZZ words"))], row)).join(""), lines(size)) + END;
  const [DOWN, UNDER] = ['<w:vMerge w:val="restart"/>', "<w:vMerge/>"];
  const five = ["ZZ one", "ZZ two", "ZZ three", "ZZ four", "ZZ five"].map((one) => W.text(one)).join("");
  const last = W.row([cell(3000, W.text("ZZ x")), cell(6026, W.text("ZZ y"))]);
  // A table whose first row is cut by the end of the page, after more or less room.
  const atPageEnd = (room: number, first = "") =>
    Array.from({ length: 50 }, (_, at) => W.text("ZZ line " + at, spaced(0, 0))).join("") + W.text("ZZ room", spaced(0, room)) +
    table([1500, 7500], W.row([cell(1500, W.text("ZZ No.", first + spaced(0, 0))), cell(7500, W.text(LONG.repeat(3), spaced(0, 400)))]) + W.row([cell(1500, W.text("ZZ Two", spaced(0, 0))), cell(7500, W.text("ZZ next", spaced(0, 0)))]), "") + END;
  const struck = (more = "") => "<w:r><w:rPr><w:strike/>" + more + "</w:rPr><w:tab/></w:r>";
  const places = W.text(LONG, '<w:jc w:val="both"/>') + [-147, 0, 110].map((at) => START + table([3000, 5000], W.row([cell(3000, W.text("ZZ x")), cell(5000, W.text("ZZ y"))]), '<w:tblInd w:w="' + at + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>')).join("") + END;

  return {
    // Numbers and their words.
    "a line that both hangs and says it does not": {
      body: W.text(LONG, numbered(1) + '<w:ind w:left="720" w:right="0" w:firstLine="0" w:hanging="900"/>') + W.p(W.run("•") + TAB + W.run(LONG), '<w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs><w:ind w:left="720" w:right="0" w:firstLine="0" w:hanging="720"/>') + END,
      numbering: NUMBERING,
    },
    "a number whose words go to a stop of their own": {
      body: START + W.text(LONG, numbered(2) + '<w:tabs><w:tab w:val="left" w:pos="1134"/></w:tabs><w:ind w:left="567" w:firstLine="0"/>') + W.text("ZZ between") + W.text(LONG, numbered(3) + '<w:ind w:left="0" w:firstLine="0"/>') + END,
      numbering: NUMBERING,
    },
    "sections that repeat, in a file that adds spaces up": {
      body: START + W.repeat("repeat.contacts", W.text("ZZ first", spaced(360, 0)) + W.when("co", W.text("ZZ corporate", spaced(0, 120))) + W.text("ZZ last", spaced(0, 240))) + END,
      conditions: { co: { field: "contact.isCorporate", operator: "truthy" } }, addsSpaces: true, compat: 14,
    },
    // Tables.
    "many rows with thin lines": { body: many(2) },
    "many rows with thick lines": { body: many(12) },
    "many rows of a set height": { body: many(4, '<w:trHeight w:val="500"/>') },
    "a tall cell beside short rows": {
      body: START + table([3000, 6026], W.row([cell(3000, five, DOWN), cell(6026, W.text("ZZ a"))]) + W.row([cell(3000, W.text(""), UNDER), cell(6026, W.text("ZZ b"))]) + W.row([cell(3000, W.text(""), UNDER), cell(6026, W.text("ZZ c"))]) + last) + END,
    },
    "a word too long for its cell": {
      body: START + table([1500, 1500, 6026], W.row([cell(1500, W.text("ZZ AbcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOP")), cell(1500, W.text("ZZ b")), cell(6026, W.text("ZZ c"))]) + W.row([cell(3000, W.text("ZZ x"), '<w:gridSpan w:val="2"/>'), cell(6026, W.text("ZZ y"))])) + END,
    },
    "tables that stand in and out, in an old file": { body: places, compat: 14 },
    "tables that stand in and out, in a new file": { body: places },
    "a row kept with the next one at the end of a page": { body: atPageEnd(1200, "<w:keepNext/>") },
    "the last line of a cell at the end of a page": { body: atPageEnd(400) },
    "the last line of a cell just before the end of a page": { body: atPageEnd(960) },
    // Text.
    "a tab with a line through it": { body: W.p(W.run("ZZ Label", "<w:strike/>") + struck() + W.run("ZZ words", "<w:strike/>")) + W.p(W.run("ZZ Label") + struck('<w:u w:val="single"/>') + W.run("ZZ words")) + END },
    "words in a colour": { body: W.p(W.run("ZZ write to ") + W.run("zz@example.com", '<w:color w:val="0563C1"/><w:u w:val="single"/>') + W.run(" or ") + W.field("custom.other", "Other", '<w:color w:val="FF0000"/>')) + END },
  };
}
