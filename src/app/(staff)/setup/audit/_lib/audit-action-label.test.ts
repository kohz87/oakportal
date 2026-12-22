import { describe, expect, it } from "vitest";
import { auditActionLabel } from "./audit-action-label";

describe("auditActionLabel", () => {
  it("uses the table first", () => {
    expect(auditActionLabel("SIGN_IN")).toBe("Sign-in");
  });
  it("labels the first Microsoft sign-in link", () => {
    expect(auditActionLabel("MICROSOFT_ACCOUNT_LINKED")).toBe("Linked");
    expect(auditActionLabel("MICROSOFT_ACCOUNT_UNLINKED")).toBe("Unlinked");
  });
  it("matches whole words only, so ASSIGNED is not Signed", () => {
    expect(auditActionLabel("CLIENT_SERVICE_ASSIGNED")).toBe("Assigned");
    expect(auditActionLabel("ENVELOPE_SIGNED")).toBe("Signed");
  });
  it("spells Finalised as the app does", () => {
    expect(auditActionLabel("DOCUMENT_FINALISED")).toBe("Finalised");
  });
  it("calls a signing link shown to staff Shown, not Copied", () => {
    expect(auditActionLabel("ESIGNING_LINK_COPIED")).toBe("Shown");
  });
  it("reads the company name change and the SSIC list actions in words", () => {
    expect(auditActionLabel("COMPANY_NAME_CHANGED")).toBe("Updated");
    expect(auditActionLabel("SSIC_CODE_ADDED")).toBe("Created");
    expect(auditActionLabel("SSIC_CODE_CHANGED")).toBe("Updated");
    expect(auditActionLabel("SSIC_CODE_ARCHIVED")).toBe("Archived");
    expect(auditActionLabel("SSIC_CODE_RESTORED")).toBe("Restored");
    expect(auditActionLabel("SSIC_LIST_IMPORTED")).toBe("Imported");
  });
  it("reads the automation actions in words", () => {
    expect(auditActionLabel("AUTOMATION_STEP_FAILED")).toBe("Automation step needs a person");
    expect(auditActionLabel("AUTOMATION_PAUSED")).toBe("Automation paused");
    expect(auditActionLabel("AUTOMATION_ENABLED")).toBe("Automation turned on");
    expect(auditActionLabel("AUTOMATION_STEP_DISMISSED")).toBe("Step dismissed");
    expect(auditActionLabel("AUTOMATION_EVENT_SKIPPED")).toBe("Automation event skipped");
    expect(auditActionLabel("FORM_AI_REVIEW")).toBe("AI review written");
  });
  it("falls back to the last word", () => {
    expect(auditActionLabel("SOMETHING_ODD")).toBe("Odd");
  });
});
