import { describe, expect, it } from "vitest";
import { mondayOf } from "./monday-of";

describe("mondayOf", () => {
  it("returns the Monday of the same week", () => {
    expect(mondayOf("2026-11-30")).toBe("2026-11-30"); // a Monday
    expect(mondayOf("2026-12-06")).toBe("2026-11-30"); // the Sunday after
    expect(mondayOf("2026-11-25")).toBe("2026-11-23");
  });
});
