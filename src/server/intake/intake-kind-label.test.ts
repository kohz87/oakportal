import { describe, expect, it } from "vitest";
import { intakeKindLabel } from "./intake-kind-label";

describe("intakeKindLabel", () => {
  it("names the automation an item came from, and no other source", () => {
    expect(intakeKindLabel("AUTOMATION", "ZZ UX TEST onboarding")).toBe("From automation ZZ UX TEST onboarding");
    expect(intakeKindLabel("AUTOMATION")).toBe("From automation");
    expect(intakeKindLabel("FORM", "ZZ Test form")).toBe("Form");
  });
});
