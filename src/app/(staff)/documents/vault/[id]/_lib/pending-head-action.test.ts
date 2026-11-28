import { describe, expect, it } from "vitest";
import { pendingHeadAction } from "./pending-head-action";

const base = { documentId: "d1", pending: true, deleted: false, financialMode: "button" as const, hasReading: false, approved: false };

describe("pendingHeadAction", () => {
  it("offers Review and approve when there is a reading to approve", () => {
    expect(pendingHeadAction({ ...base, financialMode: "form", hasReading: true })).toEqual({ label: "Review and approve", href: "#financial" });
  });
  it("offers Enter details for a pending document with no reading, opening the form", () => {
    expect(pendingHeadAction(base)).toEqual({ label: "Enter details", href: "/documents/vault/d1?financial=1#financial" });
    expect(pendingHeadAction({ ...base, financialMode: "form" })).toEqual({ label: "Enter details", href: "#financial" });
  });
  it("offers nothing for an approved, deleted, non-pending or BizFile document", () => {
    expect(pendingHeadAction({ ...base, financialMode: "form", hasReading: true, approved: true })).toBeNull();
    expect(pendingHeadAction({ ...base, deleted: true })).toBeNull();
    expect(pendingHeadAction({ ...base, pending: false })).toBeNull();
    expect(pendingHeadAction({ ...base, financialMode: "none" })).toBeNull();
  });
});
