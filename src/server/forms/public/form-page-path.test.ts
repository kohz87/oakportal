import { describe, expect, it } from "vitest";
import { formPagePath } from "./form-page-path";

describe("formPagePath", () => {
  it("writes the page to open and the review step", () => {
    expect(formPagePath("f1", { draft: "t", page: "k2" })).toBe("/f/f1?draft=t&page=k2");
    expect(formPagePath("f1", { draft: "t", page: null })).toBe("/f/f1?draft=t");
    expect(formPagePath("f1", { draft: "t", review: true })).toBe("/f/f1?draft=t&review=1");
    expect(formPagePath("f1", { draft: "t", stepped: true })).toBe("/f/f1?draft=t&step=1");
  });

  it("builds the public page path with only the codes and tokens it is given", () => {
    expect(formPagePath("kopi-lane-onboarding")).toBe("/f/kopi-lane-onboarding");
    expect(formPagePath("kopi-lane-onboarding", { draft: "abc_DEF-123", msg: "saved" })).toBe(
      "/f/kopi-lane-onboarding?draft=abc_DEF-123&msg=saved",
    );
    expect(formPagePath("kopi-lane-onboarding", { done: true })).toBe("/f/kopi-lane-onboarding?done=1");
    expect(formPagePath("kopi-lane-onboarding", { done: true, receipt: "page.c1.1700000000.abc_-" })).toBe(
      "/f/kopi-lane-onboarding?done=1&r=page.c1.1700000000.abc_-",
    );
    expect(formPagePath("kopi-lane-onboarding", { done: true, receipt: null })).toBe("/f/kopi-lane-onboarding?done=1");
    expect(formPagePath("kopi-lane-onboarding", { msg: "invalid", bad: ["email", "nric"] })).toBe("/f/kopi-lane-onboarding?msg=invalid&bad=email%2Cnric");
    expect(formPagePath("kopi-lane-onboarding", { msg: "invalid", bad: [] })).toBe("/f/kopi-lane-onboarding?msg=invalid");
  });
});
