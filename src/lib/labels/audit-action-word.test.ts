import { describe, expect, it } from "vitest";
import { auditActionWord } from "./audit-action-word";

describe("auditActionWord", () => {
  it("uses the last word as plain words with a capital", () => {
    expect(auditActionWord("COMPANY_OFFICER_ADDED")).toBe("Added");
    expect(auditActionWord("contact_updated")).toBe("Updated");
    expect(auditActionWord("REMINDER_SENT")).toBe("Sent");
    expect(auditActionWord("FORM_SUBMITTED")).toBe("Submitted");
  });
  it("puts a bare present-tense word in the past tense, so no pill reads SAVE, VIEW or CREATE", () => {
    expect(auditActionWord("VIEW")).toBe("Viewed");
    expect(auditActionWord("CREATE")).toBe("Created");
    expect(auditActionWord("SAVE")).toBe("Saved");
    expect(auditActionWord("CHANGED")).toBe("Changed");
  });
  it("calls a signing link shown to staff Shown, not Copied", () => {
    expect(auditActionWord("ESIGNING_LINK_COPIED")).toBe("Shown");
  });
  it("copes with an empty key", () => {
    expect(auditActionWord("")).toBe("");
  });
});
