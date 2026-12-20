import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HtmlOrSourceEditor } from "./HtmlOrSourceEditor";

describe("HtmlOrSourceEditor", () => {
  it("opens plain formatting in the editor", () => {
    const html = renderToStaticMarkup(<HtmlOrSourceEditor label="ZZ answer" value="<p>ZZ <b>text</b></p>" onChange={() => {}} />);
    expect(html).toContain('aria-label="ZZ answer: formatting"');
    expect(html).not.toContain("Edit HTML");
  });

  it("opens an answer with a table as source, untouched", () => {
    const stored = "<table><tr><td>ZZ cell</td></tr></table>";
    const html = renderToStaticMarkup(<HtmlOrSourceEditor label="ZZ answer" value={stored} onChange={() => {}} />);
    expect(html).toContain("Edit HTML");
    expect(html).toContain("&lt;table&gt;&lt;tr&gt;&lt;td&gt;ZZ cell");
    expect(html).not.toContain('role="toolbar"');
  });

  it("opens a heading, an image and a span as source", () => {
    for (const stored of ["<h2>ZZ</h2>", '<p><img src="https://example.test/zz.png"></p>', '<p><span style="color:red">ZZ</span></p>']) {
      expect(renderToStaticMarkup(<HtmlOrSourceEditor label="ZZ" value={stored} onChange={() => {}} />)).toContain("Edit HTML");
    }
  });
});
