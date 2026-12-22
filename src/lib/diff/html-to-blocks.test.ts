import { describe, expect, it } from "vitest";
import { diffBlocks } from "./diff-blocks";
import { htmlToBlocks } from "./html-to-blocks";

const read = (html: string) => htmlToBlocks(html).map((block) => [block.look, block.text]);
const kinds = (before: string, after: string) => diffBlocks(htmlToBlocks(before), htmlToBlocks(after)).map((row) => row.kind + (row.formatOnly ? " (format)" : ""));

describe("htmlToBlocks", () => {
  it("reads paragraphs, headings, lists, quotations, rows, rules and pictures in order", () => {
    const html =
      "<h1>Notice</h1>\n<p>Dear <strong>{{contact.name}}</strong>,<br>hello</p>\n<ul><li><p>One</p><p>More of one</p></li><li>Two<ol><li>Nested</li></ol></li></ul>" +
      '<blockquote><p>Said</p></blockquote><hr><table><tbody><tr><th><p>Name</p></th><td></td><td><p>A</p><p>B</p></td></tr></tbody></table><p><img src="data:image/png;base64,AA"></p>';
    expect(read(html)).toEqual([
      ["h1", "Notice"], ["p", "Dear {{contact.name}},\nhello"], ["li", "One"], ["p", "More of one"], ["li", "Two"], ["li", "Nested"],
      ["quote", "Said"], ["rule", ""], ["row", "Name |  | A\nB"], ["picture", ""],
    ]);
  });

  it("keeps a blank line, plain text outside a block, and text around a picture", () => {
    expect(read("Loose<p><br></p><p>a<img src=x>b</p>")).toEqual([["p", "Loose"], ["p", ""], ["p", "a"], ["picture", ""], ["p", "b"]]);
  });

  it("tells an empty first cell from an empty last one", () => {
    expect(kinds("<table><tr><td></td><td>B</td></tr></table>", "<table><tr><td>B</td><td></td></tr></table>")).toEqual(["changed"]);
  });

  it("a change of look alone is a change, and the same look written another way is not", () => {
    expect(kinds("<p>The Company</p>", "<p>The <strong>Company</strong></p>")).toEqual(["changed (format)"]);
    expect(kinds("<p>The Company</p>", "<h2>The Company</h2>")).toEqual(["changed (format)"]);
    expect(kinds("<p>The Company</p>", '<p style="text-align:center">The Company</p>')).toEqual(["changed (format)"]);
    expect(kinds("<p><strong>The</strong><strong> Company</strong></p>", "<p><strong>The Company</strong> </p>")).toEqual(["same"]);
  });

  it("shows an edited paragraph as edited and a new one as new", () => {
    expect(kinds("<p>The directors passed the resolution.</p><p>Dated today.</p>", "<p>All the directors passed the resolution.</p><p>Signed by the chair:</p><p>Dated today.</p>")).toEqual(["changed", "added", "same"]);
  });

  it("a replaced picture is a change", () => {
    expect(kinds('<p><img src="data:image/png;base64,AA"></p>', '<p><img src="data:image/png;base64,BB"></p>')).toEqual(["removed", "added"]);
    expect(kinds("<p>A</p><hr>", "<p>A</p><p></p>")).toEqual(["same", "removed", "added"]);
  });
});
