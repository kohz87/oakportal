import { describe, expect, it } from "vitest";
import { isRefusedInSection } from "./is-refused-in-section";

describe("isRefusedInSection", () => {
  it("refuses an upload, a signature and a name check", () => {
    for (const type of ["FILE_UPLOAD", "SIGNATURE", "COMPANY_NAME_CHECK"]) expect(isRefusedInSection(type)).toBe(true);
  });

  it("does not refuse a hidden question or an ordinary one", () => {
    for (const type of ["HIDDEN", "SHORT_TEXT", "DROPDOWN"]) expect(isRefusedInSection(type)).toBe(false);
  });
});
