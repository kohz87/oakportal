import { describe, expect, it } from "vitest";
import { fillSanitisedHtmlTokens } from "./fill-sanitised-html-tokens";

describe("fillSanitisedHtmlTokens", () => {
  it("fills tokens from nested data and escapes the values", () => {
    const html = fillSanitisedHtmlTokens("<p>{{company.name}} on {{ today }}</p>", { company: { name: "Kopi <Lane> Pte Ltd" }, today: "1 Dec 2026" });
    expect(html).toBe("<p>Kopi &lt;Lane&gt; Pte Ltd on 1 Dec 2026</p>");
  });
  it("never puts a value inside a tag: a token in a link stays as written", () => {
    const html = fillSanitisedHtmlTokens('<p><a href="{{link}}">Open</a> {{link}}</p>', { link: "javascript:alert(1)" });
    expect(html).toBe('<p><a href="{{link}}">Open</a> javascript:alert(1)</p>');
  });
  it("does not build a marked span inside an attribute for a missing value", () => {
    const html = fillSanitisedHtmlTokens('<p><a href="{{missing.url}}" title="{{missing.t}}">Open</a></p>', {});
    expect(html).toBe('<p><a href="{{missing.url}}" title="{{missing.t}}">Open</a></p>');
  });
  it("keeps the lines of an address, as a template with editor text does", () => {
    const html = fillSanitisedHtmlTokens("<p>{{company.registeredAddress}}</p>", { company: { registeredAddress: "1 ZZ <Road>\r\n#05-12\nSingapore 048616" } });
    expect(html).toBe("<p>1 ZZ &lt;Road&gt;<br>#05-12<br>Singapore 048616</p>");
  });
  it("keeps a missing value visible as a marked token", () => {
    expect(fillSanitisedHtmlTokens("<p>{{meeting.venue}}</p>", {})).toBe('<p><span class="tpl-missing">{{meeting.venue}}</span></p>');
  });
});
