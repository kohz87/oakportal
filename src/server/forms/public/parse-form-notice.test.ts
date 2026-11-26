import { describe, expect, it } from "vitest";
import { parseFormNotice } from "./parse-form-notice";

describe("parseFormNotice", () => {
  it("accepts known codes only", () => {
    expect(parseFormNotice("saved")).toBe("saved");
    expect(parseFormNotice("draft-expired")).toBe("draft-expired");
    expect(parseFormNotice("<script>")).toBeNull();
    expect(parseFormNotice(undefined)).toBeNull();
  });
});
