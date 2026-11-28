import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next-path";

describe("safeNextPath", () => {
  it("keeps a local path with its query", () => {
    expect(safeNextPath("/tasks?status=OPEN")).toBe("/tasks?status=OPEN");
  });
  it("falls back to home for anything else", () => {
    for (const bad of [null, undefined, "", "tasks", "//evil.example", "https://evil.example", "/\\evil.example", "/a\nb"]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });
  it("refuses a backslash anywhere in the path", () => {
    expect(safeNextPath("/tasks\\..\\evil")).toBe("/");
  });
});
