import { expect, it } from "vitest";
import { sectionReachText } from "./section-reach-text";

it("says which templates and services a change reaches", () => {
  expect(sectionReachText(0, [])).toBe("No template or service uses it yet.");
  expect(sectionReachText(2, ["Payroll"])).toBe("Used by 2 templates and 1 service (Payroll).");
});
