import { describe, expect, it } from "vitest";
import { parseFinancialReply } from "./parse-financial-reply";

describe("parseFinancialReply", () => {
  it("reads a JSON object inside prose and fences", () => {
    const reply = 'Here you go:\n```json\n{"kind":"INVOICE","vendorName":"Harbourline Logistics Pte. Ltd.","total":"107.00","lines":[{"description":"Freight","quantity":"1","unitPrice":"100","amount":"100"}]}\n```';
    const parsed = parseFinancialReply(reply);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.vendorName).toBe("Harbourline Logistics Pte. Ltd.");
    expect(parsed.value.total).toBe("107.00");
    expect(parsed.value.lines[0]?.amount).toBe("100");
  });

  it("drops a scalar that does not check out and keeps the rest", () => {
    const parsed = parseFinancialReply('{"documentDate":"2026-02-30","total":"abc","vendorName":"Kopi Lane Cafe"}');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.documentDate).toBeNull();
    expect(parsed.value.total).toBeNull();
    expect(parsed.value.vendorName).toBe("Kopi Lane Cafe");
  });

  it("accepts numbers printed as JSON numbers", () => {
    const parsed = parseFinancialReply('{"total": 12.5, "lines": []}');
    expect(parsed.ok && parsed.value.total).toBe("12.5");
  });

  it("refuses a reply with no JSON object or a line without a description", () => {
    expect(parseFinancialReply("sorry, I cannot read this").ok).toBe(false);
    expect(parseFinancialReply('{"lines":[{"description":""}]}').ok).toBe(false);
    expect(parseFinancialReply("{not json}").ok).toBe(false);
  });
});
