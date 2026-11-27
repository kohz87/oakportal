import { describe, expect, it } from "vitest";
import { auditActionWord } from "./audit-action-word";

describe("auditActionWord", () => {
  it("uses the last word in capitals", () => {
    expect(auditActionWord("COMPANY_OFFICER_ADDED")).toBe("ADDED");
    expect(auditActionWord("VIEW")).toBe("VIEW");
    expect(auditActionWord("contact_updated")).toBe("UPDATED");
  });
  it("copes with an empty key", () => {
    expect(auditActionWord("")).toBe("");
  });
});
