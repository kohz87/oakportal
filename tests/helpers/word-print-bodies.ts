import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { wordSample } from "./word-sample";

const W = wordSample();
export type PrintBody = { body: string; styles?: string; numbering?: string; margins?: readonly number[]; compat?: number; addsSpaces?: boolean; conditions?: Record<string, OakDocCondition> };

// Made-up Word files that must print in Oakportal as they do in Word, each with the thing its name says.
export function wordPrintBodies(): Readonly<Record<string, PrintBody>> {
  const LONG = "ZZ AVAILABLE words that most of this Document is made of, To go on for long enough to take more than one line of the page, so that where lines break is seen too. ";
  const line = (side: string, size = 4) => "<w:pBdr><w:" + side + ' w:val="single" w:sz="' + size + '" w:space="1" w:color="auto"/></w:pBdr>';
  const spaced = (attributes: string) => "<w:spacing " + attributes + "/>";
  const indent = (attributes: string) => "<w:ind " + attributes + "/>";
  const stops = (...at: number[]) => "<w:tabs>" + at.map((one) => '<w:tab w:val="left" w:pos="' + one + '"/>').join("") + "</w:tabs>";
  const TAB = "<w:r><w:tab/></w:r>";
  const styled = (id: string, more = "") => '<w:pStyle w:val="' + id + '"/>' + more;
  const numbered = (list: number, level = 0) => '<w:numPr><w:ilvl w:val="' + level + '"/><w:numId w:val="' + list + '"/></w:numPr>';
  const ALL = ["top", "left", "bottom", "right", "insideH", "insideV"];
  const cell = (content: string, width: number) => '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/></w:tcPr>' + content + "</w:tc>";
  const merged = (how: string, content: string) => '<w:tc><w:tcPr><w:tcW w:w="3000" w:type="dxa"/><w:vMerge w:val="' + how + '"/></w:tcPr>' + content + "</w:tc>";
  const row = (left: string, right: string) => W.row([cell(left, 3000), cell(right, 6026)]);
  const table = (sides: readonly string[], rows: string, thick: Record<string, number> = {}) =>
    '<w:tbl><w:tblPr><w:tblW w:w="9026" w:type="dxa"/><w:tblBorders>' + ALL.map((side) => "<w:" + side + (sides.includes(side) ? ' w:val="single" w:sz="' + (thick[side] ?? 4) + '"/>' : ' w:val="nil"/>')).join("") + '</w:tblBorders><w:tblCellMar><w:left w:w="108" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="3000"/><w:gridCol w:w="6026"/></w:tblGrid>' + rows + "</w:tbl>";
  const PEOPLE = W.repeat("repeat.shareholders", row(W.p(W.field("shareholder.name")), W.text("ZZ held")));

  const style = (id: string, name: string, paragraph: string, text = "") => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:pPr>' + paragraph + "</w:pPr><w:rPr>" + text + "</w:rPr></w:style>";
  const STYLES = [
    style("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="28"/>'),
    style("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="120" w:after="60"/><w:outlineLvl w:val="1"/>', '<w:i/><w:sz w:val="22"/>'),
    style("Middle", "ZZ Middle", '<w:jc w:val="center"/>'),
    style("Right", "ZZ Right", '<w:jc w:val="right"/>'),
    style("Close", "ZZ Close", '<w:spacing w:before="200" w:after="200"/><w:contextualSpacing/>'),
  ].join("");
  const level = (index: number, format: string, text: string, left: number, hanging: number, font = "") => '<w:lvl w:ilvl="' + index + '"><w:start w:val="1"/><w:numFmt w:val="' + format + '"/><w:lvlText w:val="' + text + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + left + '" w:hanging="' + hanging + '"/></w:pPr>' + (font ? '<w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:hint="default"/></w:rPr>' : "") + "</w:lvl>";
  const lists = [
    level(0, "decimal", "%1.", 720, 360) + level(1, "decimal", "%2.", 1440, 720),
    level(0, "bullet", "\uf0b7", 720, 360, "Symbol"),
    level(0, "decimal", "%1.", 720, 720),
    level(0, "lowerLetter", "(%1)", 720, 720) + level(1, "lowerRoman", "(%2)", 1440, 720),
    level(0, "upperRoman", "%1.", 720, 720),
    level(0, "decimal", "%1)", 720, 360),
    level(0, "upperLetter", "%1", 720, 360),
  ];
  const NUMBERING = lists.map((levels, index) => '<w:abstractNum w:abstractNumId="' + index + '"><w:multiLevelType w:val="multilevel"/>' + levels + "</w:abstractNum>").join("") + lists.map((_levels, index) => '<w:num w:numId="' + (index + 1) + '"><w:abstractNumId w:val="' + index + '"/></w:num>').join("");

  const LINED = '<w:r><w:rPr><w:u w:val="single"/></w:rPr><w:tab/></w:r>';
  const FRAME = "<w:tblBorders>" + ALL.map((side) => "<w:" + side + ' w:val="single" w:sz="4"/>').join("") + "</w:tblBorders>";
  const FRAMED = '<w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="4" w:color="auto"/></w:pBdr>';
  const FEE = { fee: { field: "custom.fees", operator: "truthy" as const } };
  const BOTH = '<w:jc w:val="both"/>';
  const SOME = "the company hereby confirms that all of its directors have read and agreed to this letter and to every fee in it as set out below unless a later letter says otherwise in words of its own so that no part of it can be taken to mean more than it says here".split(" ");
  // Paragraphs of words in an order of their own each, so that many lines end near the edge.
  const JUSTIFIED = Array.from({ length: 14 }, (_, at) => W.p(W.run("ZZ " + Array.from({ length: 48 }, (_word, index) => SOME[(at * 17 + index * (at + 3)) % SOME.length]).join(" "), at % 3 === 0 ? '<w:sz w:val="22"/>' : "") + (at % 5 === 0 ? "<w:r><w:br/></w:r>" + W.run("ZZ bold and more words after a break", "<w:b/>") : ""), BOTH + (at % 4 === 1 ? indent('w:left="720" w:hanging="720"') : ""))).join("") + W.text("ZZ end");
  return {
    "dates, capitals and blank lines": { body: W.p(W.run("ZZ Dated ") + W.field("custom.signed", "Signed · d MMMM yyyy") + W.run(" by ") + W.field("company.name", "Name · UPPERCASE")) + W.text("") + W.p(W.run("ZZ the words that most of this document is made of, going on for long enough to take more than one line of the page, so that breaking lines is seen too. ", "<w:b/><w:caps/>")) + W.text("ZZ end") },
    "spacing, indents and small text": { body: W.text(LONG, spaced('w:before="240" w:after="200" w:line="276" w:lineRule="auto"')) + W.text(LONG, spaced('w:after="120"') + indent('w:left="720" w:hanging="720"')) + W.p(W.run(LONG, '<w:sz w:val="16"/>')) + W.text("ZZ end") },
    "lines to sign on": { body: W.text(LONG) + W.text("", spaced('w:before="800"') + line("bottom", 12)) + W.text("ZZ Name") + W.text("ZZ Date", line("top") + indent('w:right="5000"')) + W.text("ZZ end") },
    "tables without lines and cut at rows that repeat": { body: W.text("ZZ start") + table([], row(W.text("ZZ Name"), W.text(LONG))) + W.text("ZZ between") + table(ALL, row(W.text("ZZ Name"), W.text("ZZ Shares")) + PEOPLE + row(W.text("ZZ Total"), W.text("ZZ all"))) + W.text("ZZ end") },
    "resolutions and officers": { body: W.text("ZZ RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]", spaced('w:after="120"'))) + W.repeat("repeat.officers.secretary", W.text("", spaced('w:before="800"') + line("bottom")) + W.p(W.field("officer.name")) + W.text("ZZ Secretary")) + W.text("ZZ end") },
    // Fault 1 of the review.
    "resolutions with an indent of their own": { body: W.text("ZZ RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]", spaced('w:after="120"') + indent('w:left="720"'))) + W.text("ZZ end") },
    "resolutions that hang": { body: W.text("ZZ RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]", spaced('w:after="120"') + indent('w:left="720" w:hanging="720"'))) + W.text("ZZ end") },
    // Faults 2 and 4.
    "a style that puts text in the middle or at the right": { body: W.text(LONG, styled("Middle")) + W.text("ZZ right", styled("Right")) + W.text("ZZ end"), styles: STYLES },
    "headings": { body: W.text("ZZ Title", styled("Heading1")) + W.text(LONG) + W.text("ZZ under it", styled("Heading2")) + W.text("ZZ end"), styles: STYLES },
    // Fault 6: only the frame, or only lines between the rows.
    "a cut table with a thick frame": { body: W.text("ZZ start") + table(["top", "left", "bottom", "right"], row(W.text("ZZ Name"), W.text("ZZ Shares")) + PEOPLE + row(W.text("ZZ Total"), W.text("ZZ all")), { top: 12, bottom: 12 }) + W.text("ZZ end") },
    "a cut table that ends in rows that repeat": { body: W.text("ZZ start") + table(["top", "bottom"], row(W.text("ZZ Name"), W.text("ZZ Shares")) + PEOPLE) + W.text("ZZ end") },
    "a cut table whose last row may drop out": { body: W.text("ZZ start") + table(["top", "bottom"], row(W.text("ZZ Name"), W.text("ZZ Shares")) + PEOPLE + W.when("fee", row(W.text("ZZ Fee"), W.text("ZZ all")))) + W.text("ZZ end"), conditions: { fee: { field: "custom.fees", operator: "truthy" } } },
    "a cut table with lines between its rows": { body: W.text("ZZ start") + table(["insideH"], PEOPLE + row(W.text("ZZ Total"), W.text("ZZ all"))) + W.text("ZZ end") },
    // Cells merged downwards, whose column the rows under them have not.
    "cells that reach down over rows": { body: W.text("ZZ start") + table(ALL, W.row([merged("restart", W.text("ZZ Tall")), cell(W.text("ZZ one"), 6026)]) + W.row([merged("continue", W.text("")), cell(W.text(LONG), 6026)]) + W.row([cell(W.text("ZZ Last"), 3000), cell(W.text("ZZ all"), 6026)])) + W.text("ZZ end") },
    // Fault 7.
    "numbered points and points under them": { body: W.text("ZZ start") + W.text(LONG, numbered(1)) + W.text(LONG, numbered(1, 1)) + W.text("ZZ point", numbered(1)) + W.text("ZZ end"), numbering: NUMBERING },
    "bullets, and a list with its own indent": { body: W.text("ZZ start") + W.text(LONG, numbered(2)) + W.text("ZZ point", numbered(2)) + W.text("ZZ middle") + W.text(LONG, numbered(3)) + W.text("ZZ end") + W.text("ZZ point", numbered(1) + indent('w:left="1000" w:hanging="500"')) + W.text(LONG, numbered(1) + indent('w:left="1000" w:hanging="500"')), numbering: NUMBERING },
    // Fault 9.
    "space where a section begins and ends": { body: W.text("ZZ start", spaced('w:after="240"')) + W.repeat("repeat.officers.secretary", W.p(W.field("officer.name"), spaced('w:before="120" w:after="360"'))) + W.text("ZZ end", spaced('w:before="300"')) },
    "lines of one style, some of which repeat, with no space between them": { body: W.text("ZZ start", styled("Close")) + W.repeat("repeat.officers.secretary", W.p(W.field("officer.name"), styled("Close"))) + W.text("ZZ after", styled("Close")) + W.text("ZZ end"), styles: STYLES },
    // Tabs.
    "a label, a tab and its value": { body: ["ZZ To", "ZZ A longer label", "ZZ Date"].map((label) => W.p(W.run(label) + TAB + W.run(": ZZ value"), stops(2835))).join("") + W.p(W.run("ZZ About") + TAB + W.run(LONG), stops(2160) + indent('w:left="2160" w:hanging="2160"')) + W.text("ZZ end") },
    "tabs without stops of their own": { body: W.p(TAB + W.run(LONG)) + W.p(W.run("ZZ a") + TAB + W.run("ZZ b") + TAB + TAB + W.run("ZZ c")) + W.p(W.run("1.") + TAB + W.run(LONG), indent('w:left="720" w:hanging="720"')) + W.text("ZZ end") },
    "two columns to sign in": { body: W.p(W.run("______________") + TAB + W.run("______________"), stops(5040)) + W.p(W.run("ZZ one") + TAB + W.run("ZZ other"), stops(5040)) + W.p(W.field("company.name") + TAB + W.field("custom.other"), stops(5040)) + W.text("ZZ end") },
    // Justified text: which words a line takes, and a line that ends in a line break.
    "justified text of a new file": { body: JUSTIFIED },
    "justified text of an old file": { body: JUSTIFIED, compat: 14 },
    "justified resolutions": { body: W.text("ZZ RESOLVED") + W.control("resolution.items", W.text("[Numbered resolutions]", spaced('w:after="120"') + BOTH)) + W.text("ZZ end") },
    // Spaces typed to line words up, a justified line with a tab among them.
    "more than one space between words": { body: W.text(LONG.replaceAll(" ", "  ") + LONG) + W.p(W.run("(a)  ") + TAB + W.run("  " + LONG.replace("this", "this   ")), indent('w:left="1134" w:hanging="567"')) + W.text("ZZ end") },
    // Lines under an empty place, in the letters of its place.
    "tabs with a line under them": { body: W.p(W.run("ZZ Name ") + LINED + LINED) + W.p(LINED + W.run("ZZ mid", '<w:u w:val="single"/>') + LINED + TAB + LINED) + W.p(W.run("ZZ s ", '<w:sz w:val="28"/>') + '<w:r><w:rPr><w:b/><w:sz w:val="28"/><w:u w:val="single"/></w:rPr><w:tab/></w:r>', stops(6000)) + W.text("ZZ end") },
    // Numbers of all kinds.
    "points (a), and (i) under them": { body: W.text("ZZ start") + W.text(LONG, numbered(4)) + W.text(LONG, numbered(4, 1)) + W.text("ZZ point", numbered(4, 1)) + W.text("ZZ point", numbered(4)) + W.text("ZZ end"), numbering: NUMBERING },
    "points I., 1) and A": { body: W.text("ZZ start") + [5, 6, 7].map((list) => W.text(LONG, numbered(list)) + W.text("ZZ point", numbered(list)) + W.text("ZZ between")).join(""), numbering: NUMBERING },
    // The table says how wide it is, whatever its columns add up to.
    "tables wider and narrower than their columns": { body: [["dxa", 9026], ["pct", 5000], ["pct", 3000]].map(([type, wide]) => W.text("ZZ start") + '<w:tbl><w:tblPr><w:tblW w:w="' + wide + '" w:type="' + type + '"/>' + FRAME + '</w:tblPr><w:tblGrid><w:gridCol w:w="2000"/><w:gridCol w:w="5000"/></w:tblGrid>' + row(W.text("ZZ Name"), W.text(LONG)) + "</w:tbl>").join("") + W.text("ZZ end") },
    "rows that stay whole at the end of a page": { body: W.text("ZZ line").repeat(55) + table(ALL, [1, 2, 3].map((one) => W.row([cell(W.text("ZZ " + one), 3000), cell(W.text("ZZ held") + W.text("ZZ more") + W.text("ZZ last"), 6026)], "<w:cantSplit/>")).join("")) + W.text("ZZ end") },
    // Which paragraphs meet is known only once the sections that print are.
    "spaces where sections meet, in a file that adds them up": { body: W.text("ZZ start", spaced('w:after="100"')) + W.repeat("repeat.directors", W.p(W.field("director.name"), spaced('w:before="200" w:after="100"')) + W.text("ZZ Director", spaced('w:before="60" w:after="100"'))) + W.when("fee", W.text("ZZ fee", spaced('w:before="400"'))) + W.text("ZZ end", spaced('w:before="300"')), conditions: FEE, compat: 14, addsSpaces: true },
    "lines where sections meet": { body: W.text("ZZ start", FRAMED) + W.when("fee", W.text("ZZ fee", FRAMED)) + W.text("ZZ after", FRAMED) + W.repeat("repeat.directors", W.p(W.field("director.name"), spaced('w:before="800"') + line("top"))) + W.text("ZZ end"), conditions: FEE },
    "points of one style that repeat, and resolutions of it": { body: W.text("ZZ start", styled("Close")) + W.repeat("repeat.directors", W.p(W.field("director.name"), styled("Close", numbered(2)))) + W.text("ZZ RESOLVED", styled("Close")) + W.control("resolution.items", W.text("[Numbered resolutions]", styled("Close"))) + W.text("ZZ end", styled("Close")), styles: STYLES, numbering: NUMBERING },
    // A person without an address or a number.
    "details a person does not have": { body: W.repeat("repeat.directors", W.p(W.field("director.name") + W.run(" of ") + W.field("director.address") + W.run(", ID ") + W.field("director.identificationNumber"))  + W.p(W.field("director.address"))) + table(ALL, W.repeat("repeat.shareholders", row(W.p(W.field("shareholder.name")), W.p(W.field("shareholder.address"))))) + W.text("ZZ end") },
    // Nothing but spaces with a line under them, for each person.
    "underlined spaces to sign on": { body: W.text("ZZ start") + W.repeat("repeat.directors", W.p(W.field("director.name")) + W.p(W.run(" ".repeat(40), '<w:u w:val="single"/>')) + W.text("ZZ Director")) + W.text("ZZ end") },
    // Text for one value only, and nothing but room.
    "text that prints only for certain answers": { body: W.text("ZZ start") + W.when("one", W.text(LONG, spaced('w:before="400" w:after="200"') + indent('w:left="720"'))) + W.when("two", table(ALL, row(W.text("ZZ Fee"), W.text(LONG)))) + W.when("none", W.text("ZZ none", FRAMED)) + W.when("fee", W.text("", spaced('w:before="800"'))) + W.text("ZZ end"), conditions: { ...FEE, one: { field: "custom.kind", operator: "equals", value: "one" }, two: { field: "custom.kind", operator: "equals", value: "two" }, none: { field: "custom.kind", operator: "equals", value: "" } } },
    // Page margins.
    "narrow margins": { body: W.text(LONG + LONG) + W.p(W.run("ZZ a") + TAB + W.run(LONG)) + table(ALL, row(W.text("ZZ Name"), W.text(LONG))) + W.text("ZZ end"), margins: [1083, 1083, 850, 1083] },
    "margins that are not the same all round": { body: W.text(LONG + LONG) + W.text("ZZ end"), margins: [1151, 1440, 1151, 1440] },
  };
}
