import { describe, expect, it } from "vitest";
import { isTextCut } from "./is-text-cut";

describe("isTextCut", () => {
  it("is false when the text fits", () => {
    expect(isTextCut({ scrollWidth: 100, clientWidth: 100, scrollHeight: 40, clientHeight: 40 })).toBe(false);
  });
  it("is true when a line is too wide or the lines run past the box", () => {
    expect(isTextCut({ scrollWidth: 300, clientWidth: 100, scrollHeight: 20, clientHeight: 20 })).toBe(true);
    expect(isTextCut({ scrollWidth: 100, clientWidth: 100, scrollHeight: 200, clientHeight: 40 })).toBe(true);
  });
  it("ignores a one pixel rounding gap", () => {
    expect(isTextCut({ scrollWidth: 101, clientWidth: 100, scrollHeight: 41, clientHeight: 40 })).toBe(false);
  });
});
