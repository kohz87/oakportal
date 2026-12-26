import { expect, it } from "vitest";
import { sectionReachText } from "./section-reach-text";

it("says which templates and services a change reaches, and names no service the person may not see", () => {
  const none = { count: 0, templates: [], serviceCount: 0, services: [] };
  expect(sectionReachText(none)).toBe("No template or service uses it yet.");
  expect(sectionReachText({ ...none, count: 2, serviceCount: 1, services: ["Payroll"] })).toBe("Used by 2 templates and 1 service (Payroll).");
  expect(sectionReachText({ ...none, serviceCount: 3 })).toBe("Used by 3 services.");
});
