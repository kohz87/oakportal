import { describe, expect, it } from "vitest";
import { formPagePath } from "./form-page-path";

describe("formPagePath", () => {
  it("builds the public page path with only the codes and tokens it is given", () => {
    expect(formPagePath("kopi-lane-onboarding")).toBe("/f/kopi-lane-onboarding");
    expect(formPagePath("kopi-lane-onboarding", { draft: "abc_DEF-123", msg: "saved" })).toBe(
      "/f/kopi-lane-onboarding?draft=abc_DEF-123&msg=saved",
    );
    expect(formPagePath("kopi-lane-onboarding", { done: true })).toBe("/f/kopi-lane-onboarding?done=1");
    expect(formPagePath("kopi-lane-onboarding", { msg: "invalid", bad: ["email", "nric"] })).toBe("/f/kopi-lane-onboarding?msg=invalid&bad=email%2Cnric");
    expect(formPagePath("kopi-lane-onboarding", { msg: "invalid", bad: [] })).toBe("/f/kopi-lane-onboarding?msg=invalid");
  });
});
