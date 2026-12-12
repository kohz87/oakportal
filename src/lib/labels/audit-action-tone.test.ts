import { describe, expect, it } from "vitest";
import { auditActionTone } from "./audit-action-tone";

describe("auditActionTone", () => {
  it("colours additions green and removals red", () => {
    expect(auditActionTone("COMPANY_OFFICER_ADDED", "change")).toBe("green");
    expect(auditActionTone("COMPANY_SHAREHOLDER_REMOVED", "change")).toBe("red");
  });
  it("colours other changes blue and kinds by their own tone", () => {
    expect(auditActionTone("COMPANY_UPDATED", "change")).toBe("blue");
    expect(auditActionTone("CONTACT_LINKED", "agent")).toBe("violet");
    expect(auditActionTone("SIGNED", "sign")).toBe("green");
    expect(auditActionTone("ESIGNING_ENVELOPE_VOIDED", "sign")).toBe("grey");
    expect(auditActionTone("ENVELOPE_SENT", "sign")).toBe("violet");
    expect(auditActionTone("FORM_SUBMITTED", "change")).toBe("violet");
  });
  it("covers the contact actions when no kind is given", () => {
    expect(auditActionTone("VIEW")).toBe("amber");
    expect(auditActionTone("CONTACT_MERGED")).toBe("violet");
    expect(auditActionTone("CONTACT_CREATED")).toBe("green");
    expect(auditActionTone("CONTACT_DETAIL_REMOVED")).toBe("red");
    expect(auditActionTone("CONTACT_UPDATED")).toBe("blue");
    expect(auditActionTone("SOMETHING_ELSE")).toBe("grey");
  });
});
