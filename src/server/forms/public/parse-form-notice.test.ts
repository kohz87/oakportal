import { describe, expect, it } from "vitest";
import { parseFormNotice } from "./parse-form-notice";

describe("parseFormNotice", () => {
  it("accepts known codes only", () => {
    expect(parseFormNotice("saved")).toBe("saved");
    expect(parseFormNotice("draft-expired")).toBe("draft-expired");
    for (const code of ["draft-emailed", "draft-email-invalid", "draft-email-failed", "draft-email-rate"]) expect(parseFormNotice(code)).toBe(code);
    expect(parseFormNotice("removed")).toBe("removed");
    expect(parseFormNotice("<script>")).toBeNull();
    expect(parseFormNotice(undefined)).toBeNull();
  });
});
