import fc from "fast-check";
import { wordSample } from "./word-sample";

const W = wordSample();
const TAB = "<w:r><w:tab/></w:r>";
const ALL = ["top", "left", "bottom", "right", "insideH", "insideV"];
const WORDS = "ZZ AVAILABLE words that this Document is made of, To go on for long enough to take more than one line of the page. ";

const paragraph = fc.record({
  style: fc.constantFrom(undefined, undefined, undefined, undefined, "Heading1", "Heading2", "Middle", "Close", "Red"),
  before: fc.constantFrom(undefined, 0, 120, 240), after: fc.constantFrom(undefined, 0, 120, 200), line: fc.constantFrom(undefined, 240, 276, 360), left: fc.constantFrom(undefined, 0, 360, 720, 1440), hanging: fc.constantFrom(undefined, 360, 720),
  align: fc.constantFrom(undefined, undefined, "center", "both", "both"), under: fc.constantFrom(undefined, undefined, undefined, 4, 12),
  stops: fc.subarray([1440, 2835, 5040], { minLength: 0 }),
  pieces: fc.array(fc.oneof({ weight: 30, arbitrary: fc.constantFrom("words" as const, "long" as const, "tab" as const, "lined" as const, "spaces" as const, "field" as const, "date" as const, "bold" as const, "underlined" as const, "small" as const) }, { weight: 1, arbitrary: fc.constant("coloured" as const) }), { minLength: 1, maxLength: 5 }),
});
const table = fc.record({
  lines: fc.subarray(ALL), thick: fc.constantFrom(4, 12), styled: fc.constantFrom(undefined, undefined, undefined, true, false), wide: fc.constantFrom(["dxa", 8000], ["dxa", 8000], ["dxa", 9000], ["pct", 5000], ["auto", 0]), whole: fc.boolean(),
  rows: fc.array(fc.record({ is: fc.constantFrom("row", "row", "people", "fee"), one: paragraph }), { minLength: 1, maxLength: 4 }),
});
const part = fc.oneof(
  { weight: 5, arbitrary: paragraph.map((one) => ({ is: "paragraph" as const, one })) },
  { weight: 2, arbitrary: table.map((one) => ({ is: "table" as const, one })) },
  { weight: 2, arbitrary: fc.record({ list: fc.constantFrom(1, 1, 2, 2, 3, 4), levels: fc.array(fc.nat(1), { minLength: 1, maxLength: 3 }), long: fc.boolean() }).map((one) => ({ is: "list" as const, one })) },
  { weight: 1, arbitrary: paragraph.map((one) => ({ is: "officers" as const, one })) },
  { weight: 1, arbitrary: paragraph.map((one) => ({ is: "fee" as const, one })) },
  { weight: 1, arbitrary: paragraph.map((one) => ({ is: "resolutions" as const, one })) },
);

// The parts of a made-up Word file, and its page margins in twentieths of a point (top, right, bottom, left).
export const anyWordFile = fc.record({ parts: fc.array(part, { minLength: 1, maxLength: 6 }), margins: fc.constantFrom([1440, 1440, 1440, 1440], [1151, 1440, 1151, 1440], [1083, 1083, 850, 1083], [720, 2000, 1000, 1134]) });
type AnyWordFile = typeof anyWordFile extends fc.Arbitrary<infer T> ? T : never;
type Paragraph = typeof paragraph extends fc.Arbitrary<infer T> ? T : never;

// What printableWord makes that file of. Resolutions can stand in only one place.
export function wordFileOf({ parts, margins }: AnyWordFile) {
  function propertiesOf({ style, before, after, line, left, hanging, align, under, stops }: Paragraph): string {
    const said = (name: string, value: number | undefined) => (value === undefined ? "" : " w:" + name + '="' + value + '"');
    return (
      (style ? '<w:pStyle w:val="' + style + '"/>' : "") + (under ? '<w:pBdr><w:bottom w:val="single" w:sz="' + under + '" w:space="1"/></w:pBdr>' : "") +
      (stops.length > 0 ? "<w:tabs>" + stops.map((at) => '<w:tab w:val="left" w:pos="' + at + '"/>').join("") + "</w:tabs>" : "") +
      "<w:spacing" + said("before", before) + said("after", after) + said("line", line) + (line ? ' w:lineRule="auto"' : "") + "/><w:ind" + said("left", left) + said("hanging", hanging) + "/>" + (align ? '<w:jc w:val="' + align + '"/>' : "")
    );
  }
  const PIECES: Record<Paragraph["pieces"][number], () => string> = {
    words: () => W.run("ZZ words "), long: () => W.run(WORDS), tab: () => TAB, lined: () => '<w:r><w:rPr><w:u w:val="single"/></w:rPr><w:tab/></w:r>', spaces: () => W.run("ZZ   far  apart  "), field: () => W.field("company.name"), date: () => W.field("custom.signed", "Signed · dddd, d MMMM yyyy"),
    bold: () => W.run("ZZ bold ", "<w:b/>"), underlined: () => W.run("ZZ under ", '<w:u w:val="single"/>'), coloured: () => W.run("ZZ red ", '<w:color w:val="FF0000"/>'), small: () => W.run("ZZ small ", '<w:sz w:val="16"/>'),
  };
  const paragraphOf = (one: Paragraph) => W.p(one.pieces.map((piece) => PIECES[piece]()).join(""), propertiesOf(one));

  const style = (id: string, name: string, properties: string, text = "") => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:pPr>' + properties + "</w:pPr><w:rPr>" + text + "</w:rPr></w:style>";
  const STYLES = [
    style("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="28"/>'),
    style("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="120"/><w:outlineLvl w:val="1"/>', "<w:i/>"),
    style("Middle", "ZZ Middle", '<w:jc w:val="center"/>'),
    style("Close", "ZZ Close", '<w:spacing w:before="200" w:after="200"/><w:contextualSpacing/>'),
    style("Red", "ZZ Red", "", '<w:color w:val="C00000"/>'),
    '<w:style w:type="table" w:styleId="Rows"><w:name w:val="ZZ Rows"/><w:tblStylePr w:type="firstRow"><w:rPr><w:b/></w:rPr></w:tblStylePr></w:style>',
  ].join("");
  const level = (index: number, format: string, text: string, left: number, hanging: number, font = "") => '<w:lvl w:ilvl="' + index + '"><w:start w:val="1"/><w:numFmt w:val="' + format + '"/><w:lvlText w:val="' + text + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + left + '" w:hanging="' + hanging + '"/></w:pPr>' + (font ? '<w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:hint="default"/></w:rPr>' : "") + "</w:lvl>";
  const LISTS = [
    level(0, "decimal", "%1.", 720, 360) + level(1, "decimal", "%2.", 1440, 720),
    level(0, "bullet", "\uf0b7", 720, 360, "Symbol") + level(1, "bullet", "–", 1080, 360, "Arial"),
    level(0, "decimal", "%1.", 720, 720) + level(1, "lowerLetter", "(%2)", 1440, 720),
    level(0, "upperRoman", "%1)", 720, 720) + level(1, "lowerRoman", "%2.", 1440, 720),
  ];
  const NUMBERING = LISTS.map((levels, index) => '<w:abstractNum w:abstractNumId="' + index + '"><w:multiLevelType w:val="multilevel"/>' + levels + "</w:abstractNum>").join("") + LISTS.map((_levels, index) => '<w:num w:numId="' + (index + 1) + '"><w:abstractNumId w:val="' + index + '"/></w:num>').join("");
  const CONDITIONS = { fee: { field: "custom.fee", operator: "truthy" as const } };
  let typed = false;
  const cell = (content: string, width: number) => '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/></w:tcPr>' + content + "</w:tc>";
  const body = parts.map((made) => {
    if (made.is === "paragraph") return paragraphOf(made.one);
    if (made.is === "fee") return W.when("fee", paragraphOf(made.one));
    if (made.is === "officers") return W.repeat("repeat.officers.secretary", paragraphOf(made.one) + W.p(W.field("officer.name")));
    if (made.is === "list") return made.one.levels.map((depth) => W.text(made.one.long ? WORDS : "ZZ point", '<w:numPr><w:ilvl w:val="' + depth + '"/><w:numId w:val="' + made.one.list + '"/></w:numPr>')).join("");
    if (made.is === "resolutions") {
      if (typed) return "";
      typed = true;
      return W.control("resolution.items", W.text("[Resolutions]", propertiesOf(made.one)));
    }
    const { lines, thick, styled, rows, wide, whole } = made.one;
    const drawn = rows.map(({ is, one }) => {
      const row = W.row([cell(is === "people" ? W.p(W.field("director.name")) : paragraphOf(one), 3000), cell(is === "people" ? W.p(W.field("director.address")) : W.text("ZZ held"), 5000)], whole ? "<w:cantSplit/>" : "");
      return is === "people" ? W.repeat("repeat.directors", row) : is === "fee" ? W.when("fee", row) : row;
    });
    return '<w:tbl><w:tblPr>' + (styled ? '<w:tblStyle w:val="Rows"/>' : "") + '<w:tblW w:w="' + wide[1] + '" w:type="' + wide[0] + '"/><w:tblBorders>' + ALL.map((side) => "<w:" + side + (lines.includes(side) ? ' w:val="single" w:sz="' + thick + '"/>' : ' w:val="nil"/>')).join("") + '</w:tblBorders><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar>' + (styled === false ? '<w:tblLook w:firstRow="0"/>' : "") + '</w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="5000"/></w:tblGrid>' + drawn.join("") + "</w:tbl>" + W.text("ZZ after");
  }).join("");
  return { body: body + W.text("ZZ end"), styles: STYLES, numbering: NUMBERING, conditions: CONDITIONS, margins };
}
