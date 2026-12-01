import { describe, expect, it } from "vitest";
import { responseCompanyLabel } from "./response-company-label";

describe("responseCompanyLabel", () => {
  it("shows the linked company", () => {
    expect(responseCompanyLabel("Harbourline Logistics Pte. Ltd.")).not.toMatch(/not on file|Not linked/);
  });
  it("shows the typed name as not on file yet", () => {
    expect(responseCompanyLabel(null, "Kopi Lane Holdings")).toMatch(/Kopi Lane Holdings.*\(not on file yet\)/);
  });
  it("says Not linked yet when nothing is known", () => {
    expect(responseCompanyLabel(null, null)).toBe("Not linked yet");
    expect(responseCompanyLabel(null)).toBe("Not linked yet");
  });
});
