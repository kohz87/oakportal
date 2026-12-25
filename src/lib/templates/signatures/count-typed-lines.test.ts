import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DIRECTORS_RESOLUTION_DOC } from "../../../../prisma/seed-data/docs/directors-resolution-doc";
import { TYPED_LINES_RESOLUTION_DOC } from "../../../../tests/helpers/typed-lines-resolution-doc";
import { renderTemplateHtml } from "../render-template-html";
import { countTypedLines } from "./count-typed-lines";

const print = (doc: typeof DIRECTORS_RESOLUTION_DOC) =>
  renderTemplateHtml({ contentJson: doc, contentHtml: null, data: { today: "25 Dec 2026", company: { name: "ZZ UX TEST Pte. Ltd." }, officers: [{ name: "ZZ Mei Tan", role: "Director" }, { name: "ZZ Joyce Lee", role: "Director" }] }, partials: [] });

describe("countTypedLines", () => {
  it("counts the lines of the old resolution, one for each officer, and none in the new one", () => {
    expect(countTypedLines(print(TYPED_LINES_RESOLUTION_DOC))).toBe(2);
    expect(countTypedLines(print(DIRECTORS_RESOLUTION_DOC))).toBe(0);
  });

  it("counts a line once and each cell of a table, and leaves short blanks and names with underscores alone", () => {
    expect(countTypedLines("<p>Signed: ______ Date: ______</p>")).toBe(1);
    expect(countTypedLines("<table><tr><td>______</td><td>__<b>____</b></td></tr></table>")).toBe(2);
    expect(countTypedLines('<p data-a="_____">No. __ of file_name</p>')).toBe(0);
  });

  it("counts as many lines as were typed, whatever stands between them", () => {
    const line = fc.record({ typed: fc.boolean(), words: fc.constantFrom("", "Signed ", "Name, director "), tag: fc.constantFrom("p", "li", "td", "h3") });
    fc.assert(
      fc.property(fc.array(line, { maxLength: 12 }), (lines) => {
        const html = lines.map(({ typed, words, tag }) => "<" + tag + ">" + words + (typed ? "<span>________</span>" : "") + "</" + tag + ">").join("");
        expect(countTypedLines(html)).toBe(lines.filter(({ typed }) => typed).length);
      }),
    );
  });
});
