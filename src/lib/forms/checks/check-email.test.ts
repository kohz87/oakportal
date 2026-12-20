import { describe, expect, it } from "vitest";
import { checkEmail } from "./check-email";

describe("checkEmail", () => {
  it("accepts a plain address", () => {
    expect(checkEmail("ana@example.test")).toBeNull();
  });

  it("refuses an address without a dot after the @", () => {
    expect(checkEmail("a@b")).toBe("Enter a valid email address.");
  });

  it("refuses a space", () => {
    expect(checkEmail("a b@c.d")).toBe("Enter a valid email address.");
  });

  it("refuses an address of 255 characters", () => {
    const local = "a".repeat(255 - "@x.yz".length);
    expect(checkEmail(local + "@x.yz")).toBe("Enter a valid email address.");
  });

  it("passes blank text", () => {
    expect(checkEmail("")).toBeNull();
  });
});
