import { describe, expect, it } from "vitest";
import { escapeLike } from "./escape-like";

describe("escapeLike", () => {
  it("escapes percent, underscore and backslash", () => {
    expect(escapeLike("50%")).toBe("50\\%");
    expect(escapeLike("a_b")).toBe("a\\_b");
    expect(escapeLike("a\\b")).toBe("a\\\\b");
  });
  it("leaves plain text alone", () => {
    expect(escapeLike("Kopi Lane Holdings")).toBe("Kopi Lane Holdings");
  });
});
