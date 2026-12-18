import { describe, expect, it } from "vitest";
import { startingCompanyChoice } from "./starting-company-choice";

describe("startingCompanyChoice", () => {
  it("keeps the top-bar company when no new company is asked for", () => {
    expect(startingCompanyChoice({ scopedCompanyId: "c1", startWithNew: false, canCreateCompany: true })).toBe("c1");
  });
  it("starts empty when there is no top-bar company", () => {
    expect(startingCompanyChoice({ scopedCompanyId: null, startWithNew: false, canCreateCompany: true })).toBe("");
  });
  it("starts on the new company choice when asked and allowed", () => {
    expect(startingCompanyChoice({ scopedCompanyId: "c1", startWithNew: true, canCreateCompany: true })).toBe("new");
  });
  it("ignores the new company choice without the permission and keeps the top-bar company", () => {
    expect(startingCompanyChoice({ scopedCompanyId: "c1", startWithNew: true, canCreateCompany: false })).toBe("c1");
  });
  it("starts empty without the permission and without a top-bar company", () => {
    expect(startingCompanyChoice({ scopedCompanyId: null, startWithNew: true, canCreateCompany: false })).toBe("");
  });
});
