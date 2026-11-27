import { describe, expect, it } from "vitest";
import { auditActionWord } from "./audit-action-word";

describe("auditActionWord", () => {
  it("uses the last word in capitals, in the present tense where the mockup does", () => {
    expect(auditActionWord("COMPANY_OFFICER_ADDED")).toBe("ADD");
    expect(auditActionWord("contact_updated")).toBe("UPDATE");
    expect(auditActionWord("VIEW")).toBe("VIEW");
  });
  it("keeps the words the mockup leaves in the past tense", () => {
    expect(auditActionWord("FORM_SUBMITTED")).toBe("SUBMITTED");
    expect(auditActionWord("SIGNED")).toBe("SIGNED");
    expect(auditActionWord("REMINDER_SENT")).toBe("SENT");
  });
  it("copes with an empty key", () => {
    expect(auditActionWord("")).toBe("");
  });
});
