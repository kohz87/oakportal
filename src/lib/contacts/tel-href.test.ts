import { describe, expect, it } from "vitest";
import { telHref } from "./tel-href";

describe("telHref", () => {
  it("keeps a leading plus and drops spaces", () => {
    expect(telHref("+65 8849 5113")).toBe("tel:+6588495113");
    expect(telHref("6123 4567")).toBe("tel:61234567");
  });
  it("gives no link for text that is not a number", () => {
    expect(telHref("n/a")).toBeNull();
  });
});
