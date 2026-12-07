import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { dropDoubledStop } from "./drop-doubled-stop";
import { isBlankHtml } from "./is-blank-html";

// Regression properties: a value ending in a full stop printed two stops when the sentence added its own, and a template with
// no visible content produced an empty PDF instead of being refused.
const words = fc.stringMatching(/^[A-Za-z0-9 ,]{1,20}$/).filter((text) => text.trim() !== "" && !text.endsWith(" "));

describe("doubled full stop", () => {
  it("a value ending in one stop followed by the sentence's stop never prints two in a row", () => {
    fc.assert(
      fc.property(words, fc.stringMatching(/^[A-Za-z ,]{0,12}$/), (base, rest) => {
        const printed = dropDoubledStop(base + ".", "." + rest) + "." + rest;
        expect(printed).not.toContain("..");
        expect(printed.startsWith(base)).toBe(true);
      }),
      { numRuns: 150 },
    );
  });
  it("leaves the value alone when no stop follows, when it has no stop, and for an ellipsis", () => {
    fc.assert(
      fc.property(words, fc.stringMatching(/^[A-Za-z ,]{0,12}$/), (base, rest) => {
        expect(dropDoubledStop(base + ".", rest)).toBe(base + ".");
        expect(dropDoubledStop(base, "." + rest)).toBe(base);
        expect(dropDoubledStop(base + "...", "." + rest)).toBe(base + "...");
      }),
      { numRuns: 150 },
    );
  });
});

describe("blank template content", () => {
  const emptyBits = fc.constantFrom("", " ", "\n", "&nbsp;", "&#160;", "\xa0", "<br>", "<p></p>", "<p> </p>", "<div><span></span></div>", "<style>p{color:red}</style>", "<title>Letter</title>");
  it("html made only of tags, spaces and non-breaking spaces is blank", () => {
    fc.assert(fc.property(fc.array(emptyBits, { maxLength: 8 }), (bits) => { expect(isBlankHtml(bits.join(""))).toBe(true); }), { numRuns: 100 });
  });
  it("html with any visible text, picture, rule or table is not blank, however much empty markup surrounds it", () => {
    fc.assert(
      fc.property(fc.array(emptyBits, { maxLength: 4 }), fc.array(emptyBits, { maxLength: 4 }), fc.constantFrom("Hello", "x", "<img src=\"a.png\">", "<hr>", "<table></table>"), (before, after, visible) => {
        expect(isBlankHtml(before.join("") + "<p>" + visible + "</p>" + after.join(""))).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
  it("the notice an Oakcloud Word template carries instead of text is not content", () => {
    expect(isBlankHtml('<p data-oakdoc-template="1">This is a Word template.</p>')).toBe(true);
  });
});
