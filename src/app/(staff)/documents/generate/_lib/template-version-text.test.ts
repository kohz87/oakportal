import { expect, it } from "vitest";
import { templateVersionText } from "./template-version-text";

it("says which version a template is and since when", () => {
  expect(templateVersionText({ version: 3, versionAt: "2026-12-12T03:00:00.000Z" })).toBe("Version 3, published 12 Dec 2026");
  expect(templateVersionText({ version: 1 })).toBe("Version 1");
  expect(templateVersionText({})).toBe("");
});
