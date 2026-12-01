import { describe, expect, it } from "vitest";
import { applyFieldCase } from "./apply-field-case";
import { decodeXmlText } from "./decode-xml-text";
import { escapeXmlText } from "./escape-xml-text";
import { evaluateCondition } from "./evaluate-condition";
import { formatPatternDate } from "./format-pattern-date";
import { parseWordXml } from "./parse-word-xml";
import { readTitleOptions } from "./read-title-options";
import { serialiseWordXml } from "./serialise-word-xml";

describe("Word XML round trip", () => {
  it("writes a part back exactly as it was read: declaration, case-sensitive names, entities, empty elements, non-ASCII", () => {
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n<w:document xmlns:w="http://x" xmlns:w14="http://y"><w:body><w:p w14:paraId="0A" x="a&amp;b&quot;c"><w:r><w:t xml:space="preserve"> Tom &amp;amp; Jerry &lt;x&gt; &#8217; café — 日本 </w:t><w:br/><w:tab/></w:r><!-- note --></w:p><w:Foo Bar="1"/></w:body></w:document>';
    expect(serialiseWordXml(parseWordXml(xml))).toBe(xml);
  });
});

describe("text helpers", () => {
  it("escapes markup and drops control characters", () => {
    expect(escapeXmlText("a & b < c > d\x01")).toBe("a &amp; b &lt; c &gt; d");
  });
  it("decodes named and numeric references", () => {
    expect(decodeXmlText("Tom &amp; &quot;J&quot; &#8217; &#x41;")).toBe('Tom & "J" ’ A');
  });
});

describe("formatPatternDate", () => {
  it("defaults to 1 Dec 2026", () => {
    expect(formatPatternDate("2026-12-01")).toBe("1 Dec 2026");
  });
  it("supports Word patterns and ordinals", () => {
    expect(formatPatternDate("2026-03-02", "dd/MM/yyyy")).toBe("02/03/2026");
    expect(formatPatternDate("2026-03-02", "do MMMM yy")).toBe("2nd March 26");
    expect(formatPatternDate("2026-03-11", "do MMM")).toBe("11th Mar");
    expect(formatPatternDate("2026-03-23", "d/M/yyyy")).toBe("23/3/2026");
  });
  it("gives nothing for a value that is not a date", () => {
    expect(formatPatternDate("1 Dec 2026")).toBeUndefined();
  });
});

describe("field options in the title", () => {
  it("reads a case and a date pattern", () => {
    expect(readTitleOptions("Full address · UPPERCASE")).toEqual({ textCase: "upper", dateFormat: null });
    expect(readTitleOptions("Resolution date · dd/MM/yyyy")).toEqual({ textCase: null, dateFormat: "dd/MM/yyyy" });
    expect(readTitleOptions("Company name · Title Case")).toEqual({ textCase: "title", dateFormat: null });
    expect(readTitleOptions("Company name")).toEqual({ textCase: null, dateFormat: null });
  });
  it("applies the case", () => {
    expect(applyFieldCase("Tan wei jie", "upper")).toBe("TAN WEI JIE");
    expect(applyFieldCase("TAN WEI JIE", "title")).toBe("Tan Wei Jie");
    expect(applyFieldCase("Tan", null)).toBe("Tan");
  });
});

describe("evaluateCondition", () => {
  it("tests for a value, equality and difference", () => {
    expect(evaluateCondition({ field: "a", operator: "truthy" }, { a: "Yes" })).toBe(true);
    expect(evaluateCondition({ field: "a", operator: "truthy" }, { a: "No" })).toBe(false);
    expect(evaluateCondition({ field: "a", operator: "truthy" }, {})).toBe(false);
    expect(evaluateCondition({ field: "a", operator: "truthy" }, { a: "S$0.00" })).toBe(false);
    expect(evaluateCondition({ field: "a", operator: "truthy" }, { a: "S$1,000.00" })).toBe(true);
    expect(evaluateCondition({ field: "a", operator: "equals", value: "x" }, { a: "x" })).toBe(true);
    expect(evaluateCondition({ field: "a", operator: "notEquals", value: "x" }, { a: "x" })).toBe(false);
  });
});
