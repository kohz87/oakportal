import { describe, expect, it } from "vitest";
import { customTaskTitle } from "./custom-task-title";

const company = "Kopi Lane Holdings Pte. Ltd.";

describe("customTaskTitle", () => {
  it("drops a title that is only the pipeline name", () => {
    expect(customTaskTitle("Client Onboarding", "Client Onboarding", company)).toBeNull();
  });

  it("drops a title that is the pipeline and company name", () => {
    expect(customTaskTitle("Client Onboarding - Kopi Lane Holdings Pte. Ltd.", "Client Onboarding", company)).toBeNull();
  });

  it("keeps a title the user wrote", () => {
    expect(customTaskTitle("Annual return, FY 2026", "Client Onboarding", company)).toBe("Annual return, FY 2026");
  });

  it("drops the ad hoc title with the company name", () => {
    expect(customTaskTitle("Ad hoc task - Kopi Lane Holdings Pte. Ltd.", "Ad hoc tasks", company)).toBeNull();
  });

  it("drops the plain ad hoc title when there is no company", () => {
    expect(customTaskTitle("Ad hoc task", "Ad hoc tasks", null)).toBeNull();
  });

  it("keeps a title the user wrote on an ad hoc task", () => {
    expect(customTaskTitle("Call the bank", "Ad hoc tasks", null)).toBe("Call the bank");
  });
});
