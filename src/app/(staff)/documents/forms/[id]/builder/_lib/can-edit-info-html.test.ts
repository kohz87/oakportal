import { describe, expect, it } from "vitest";
import { canEditInfoHtml } from "./can-edit-info-html";

describe("canEditInfoHtml", () => {
  it("accepts the tags the editor can show", () => {
    expect(canEditInfoHtml("<p>ZZ UX TEST <strong>bold</strong> <em>and</em> <b>b</b> <i>i</i></p>")).toBe(true);
    expect(canEditInfoHtml("<ul><li>one</li></ul><ol><li>two</li></ol>")).toBe(true);
    expect(canEditInfoHtml("line one<br>line two<br/>")).toBe(true);
  });

  it("accepts plain text and an empty block", () => {
    expect(canEditInfoHtml("ZZ UX TEST plain text")).toBe(true);
    expect(canEditInfoHtml("")).toBe(true);
  });

  it("accepts a link with an http, https or mailto address", () => {
    expect(canEditInfoHtml('<p><a href="https://example.test/page">ZZ UX TEST link</a></p>')).toBe(true);
    expect(canEditInfoHtml("<a href='http://example.test'>ZZ UX TEST</a>")).toBe(true);
    expect(canEditInfoHtml('<a href="mailto:person@example.test">ZZ UX TEST mail</a>')).toBe(true);
  });

  it("refuses a link with another address or extra attributes", () => {
    expect(canEditInfoHtml('<a href="javascript:alert(1)">x</a>')).toBe(false);
    expect(canEditInfoHtml('<a href="/relative">x</a>')).toBe(false);
    expect(canEditInfoHtml('<a href="https://example.test" target="_blank">x</a>')).toBe(false);
    expect(canEditInfoHtml("<a>x</a>")).toBe(false);
  });

  it("refuses other tags, even without attributes", () => {
    expect(canEditInfoHtml("<table><tr><td>x</td></tr></table>")).toBe(false);
    expect(canEditInfoHtml("<h1>ZZ UX TEST</h1>")).toBe(false);
    expect(canEditInfoHtml('<img src="https://example.test/a.png">')).toBe(false);
    expect(canEditInfoHtml("<div>x</div>")).toBe(false);
    expect(canEditInfoHtml("<span>x</span>")).toBe(false);
  });

  it("refuses style and other attributes on an allowed tag", () => {
    expect(canEditInfoHtml('<p style="color: red">x</p>')).toBe(false);
    expect(canEditInfoHtml('<p class="x">x</p>')).toBe(false);
  });

  it("refuses comments and a stray less-than sign", () => {
    expect(canEditInfoHtml("<!-- note -->")).toBe(false);
    expect(canEditInfoHtml("<p>1 < 2</p>")).toBe(false);
  });
});
