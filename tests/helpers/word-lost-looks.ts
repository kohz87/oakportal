import { wordSample } from "./word-sample";

const W = wordSample();
export type LostLook = { code: string; body: string; styles?: string; margins?: readonly number[] };

// Looks of a Word file that Oakportal has not, each with the code of the note that has to hold its version. Fault: the number in the review of round 1.
export function wordLostLooks(): Readonly<Record<string, LostLook>> {
  const styleOf = (id: string, name: string, paragraph: string, text: string) => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:pPr>' + paragraph + "</w:pPr><w:rPr>" + text + "</w:rPr></w:style>";
  const tableStyle = (part: string) => '<w:style w:type="table" w:styleId="Rows"><w:name w:val="ZZ Rows"/>' + part + "</w:style>";
  const cell = (properties: string) => '<w:tc><w:tcPr><w:tcW w:w="3000" w:type="dxa"/>' + properties + "</w:tcPr>" + W.text("ZZ cell") + "</w:tc>";
  const table = (own: string, row = "", inside = cell("")) => W.text("ZZ start") + "<w:tbl><w:tblPr>" + own + "</w:tblPr><w:tr>" + (row ? "<w:trPr>" + row + "</w:trPr>" : "") + inside + "</w:tr></w:tbl>" + W.text("ZZ end");
  const styled = (id: string) => '<w:pStyle w:val="' + id + '"/>';
  const run = (look: string) => W.p(W.run("ZZ plain ") + W.run("ZZ marked", look));
  return {
    "fault 3: a heading style in blue": { code: "text-colour", body: W.text("ZZ Title", styled("Heading1")), styles: styleOf("Heading1", "heading 1", '<w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="2F5496"/>') },
    "fault 3: a style with shading": { code: "shading", body: W.text("ZZ words", styled("Grey")), styles: styleOf("Grey", "ZZ Grey", '<w:shd w:val="clear" w:fill="D9D9D9"/>', "") },
    "fault 3: coloured resolutions": { code: "text-colour", body: W.text("ZZ start") + W.control("resolution.items", W.text("[Numbered resolutions]", styled("Red"))), styles: styleOf("Red", "ZZ Red", "", '<w:color w:val="C00000"/>') },
    "fault 5: a table style with a bold first row": { code: "table-lines", body: table('<w:tblStyle w:val="Rows"/><w:tblLook w:firstRow="1"/>'), styles: tableStyle('<w:tblStylePr w:type="firstRow"><w:rPr><w:b/></w:rPr></w:tblStylePr>') },
    "fault 5: a table style with shaded bands": { code: "table-lines", body: table('<w:tblStyle w:val="Rows"/><w:tblLook w:noHBand="0"/>'), styles: tableStyle('<w:tblStylePr w:type="band1Horz"><w:tcPr><w:shd w:val="clear" w:fill="D9D9D9"/></w:tcPr></w:tblStylePr>') },
    "fault 5: a table style that centres": { code: "table-lines", body: table('<w:tblStyle w:val="Rows"/>'), styles: tableStyle('<w:pPr><w:jc w:val="center"/></w:pPr>') },
    "fault 8: page margins wider than Oakportal has": { code: "page-setup", body: W.text("ZZ words"), margins: [1440, 6000, 1440, 1440] },
    "fault 10: a double underline": { code: "underline-look", body: run('<w:u w:val="double"/>') },
    "fault 10: letters set apart": { code: "letter-room", body: run('<w:spacing w:val="40"/>') },
    "fault 10: letters made wider": { code: "letter-room", body: run('<w:w w:val="150"/>') },
    "fault 10: raised letters": { code: "letter-room", body: run('<w:position w:val="6"/>') },
    "fault 10: a double strike": { code: "text-effect", body: run("<w:dstrike/>") },
    "fault 10: turned text in a cell": { code: "turned-text", body: table("", "", cell('<w:textDirection w:val="btLr"/>')) },
    "fault 10: a line across a cell": { code: "line-look", body: table("", "", cell('<w:tcBorders><w:tl2br w:val="single" w:sz="4"/></w:tcBorders>')) },
    "fault 10: room between cells": { code: "table-room", body: table("", '<w:tblCellSpacing w:w="60" w:type="dxa"/>') },
    "fault 10: a row that may not grow": { code: "row-height", body: table("", '<w:trHeight w:val="200" w:hRule="exact"/>') },
  };
}
