import { describe, expect, it } from "vitest";
import { DOCUMENT_FONTS } from "./document-fonts";
import { followLetter } from "./follow-letter";

const TIMES = "font-family:" + DOCUMENT_FONTS.times.stack;
const span = (style: string, text: string) => '<span style="' + style + '">' + text + "</span>";

describe("a paragraph follows the font and size its words share", () => {
  it("so its number, its bullet and its lines do too", () => {
    const words = span(TIMES + ";font-size:20pt", "ZZ one") + " " + span("font-size:20pt;" + TIMES, "two");
    expect(followLetter("<ol><li><p>" + words + "</p></li></ol>")).toBe('<ol><li style="' + TIMES + ';font-size:20pt"><p style="' + TIMES + ';font-size:20pt">' + words + "</p></li></ol>");
  });

  it("only in what they share, and not when one word differs", () => {
    const mixed = span(TIMES + ";font-size:9pt", "ZZ") + span(TIMES, "two");
    expect(followLetter("<p>" + mixed + "</p>")).toBe('<p style="' + TIMES + '">' + mixed + "</p>");
    for (const same of ["<p>" + span(TIMES, "ZZ") + " and more</p>", "<p>ZZ</p>", '<p style="text-align:center">ZZ &amp; <br>more</p>', "<p></p>"]) expect(followLetter(same)).toBe(same);
  });

  it("not counting a clause number, keeping what the paragraph has, and the same when done twice", () => {
    const html = '<p style="margin-left:36pt;text-indent:-36pt"><span style="display:inline-block;min-width:36pt">1.1</span>' + span("font-size:9pt", "ZZ") + "</p>";
    const once = followLetter(html);
    expect(once).toBe(html.replace("-36pt\"", "-36pt;font-size:9pt\""));
    expect(followLetter(once)).toBe(once);
  });
});
