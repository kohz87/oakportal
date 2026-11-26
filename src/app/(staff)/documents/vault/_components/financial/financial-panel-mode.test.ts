import { describe, expect, it } from "vitest";
import { financialPanelMode } from "./financial-panel-mode";

const base = { category: null, subCategory: null, hasReading: false, deleted: false, byHand: false } as const;

describe("financialPanelMode", () => {
  it("shows nothing for a BizFile or a binned document, even with a reading", () => {
    expect(financialPanelMode({ ...base, subCategory: "BIZFILE", category: "CORPORATE_SECRETARIAL" })).toBe("none");
    expect(financialPanelMode({ ...base, subCategory: "BIZFILE", hasReading: true })).toBe("none");
    expect(financialPanelMode({ ...base, deleted: true, category: "ACCOUNTS_PAYABLE" })).toBe("none");
  });

  it("shows the review form for payables and receivables, a reading, an expense claim, or when asked", () => {
    expect(financialPanelMode({ ...base, category: "ACCOUNTS_PAYABLE" })).toBe("form");
    expect(financialPanelMode({ ...base, category: "ACCOUNTS_RECEIVABLE" })).toBe("form");
    expect(financialPanelMode({ ...base, category: "CONTRACTS", hasReading: true })).toBe("form");
    expect(financialPanelMode({ ...base, subCategory: "EXPENSE_CLAIM", category: "PAYROLL" })).toBe("form");
    expect(financialPanelMode({ ...base, category: "CONTRACTS", byHand: true })).toBe("form");
  });

  it("offers only the read button for other documents", () => {
    expect(financialPanelMode({ ...base, category: "CONTRACTS" })).toBe("button");
    expect(financialPanelMode(base)).toBe("button");
  });
});
