import { describe, expect, it } from "vitest";
import { withSingaporeOffset } from "./with-singapore-offset";

describe("withSingaporeOffset", () => {
  it("adds +08:00 to a datetime-local value", () => {
    expect(withSingaporeOffset("2026-11-27T10:30")).toBe("2026-11-27T10:30+08:00");
  });

  it("returns undefined for empty input", () => {
    expect(withSingaporeOffset("")).toBeUndefined();
  });

  it("leaves unrecognised text for the schema to reject", () => {
    expect(withSingaporeOffset("tomorrow")).toBe("tomorrow");
  });
});
