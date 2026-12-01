import { describe, expect, it } from "vitest";
import { isBlankHtml } from "./is-blank-html";

describe("isBlankHtml", () => {
  it("treats an empty page shell as blank", () => {
    expect(isBlankHtml("<!doctype html><html><head><title>Document</title><style>p{color:red}</style></head><body><main><p><br></p></main></body></html>")).toBe(true);
    expect(isBlankHtml("")).toBe(true);
    expect(isBlankHtml("<p>&nbsp; </p>")).toBe(true);
    expect(isBlankHtml("<p>&#160;</p><p>&#xA0;</p><p>" + String.fromCharCode(160) + "</p>")).toBe(true);
  });
  it("treats the Oakcloud Word template notice as blank", () => {
    expect(isBlankHtml('<p data-oakdoc-template="true">Word-format template. Open it in Word.</p>')).toBe(true);
    expect(isBlankHtml('<p data-oakdoc-template="true">Word-format template.</p><p>Real text</p>')).toBe(false);
  });
  it("sees text, pictures, rules and tables as content", () => {
    expect(isBlankHtml("<p>Hello</p>")).toBe(false);
    expect(isBlankHtml('<img src="data:image/png;base64,AAAA">')).toBe(false);
    expect(isBlankHtml("<hr>")).toBe(false);
    expect(isBlankHtml("<table><tr><td></td></tr></table>")).toBe(false);
  });
});
