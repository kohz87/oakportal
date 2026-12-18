import { describe, expect, it } from "vitest";
import { taskShowHref } from "./task-show-href";

describe("taskShowHref", () => {
  it("leaves ?show= out for the open view", () => {
    expect(taskShowHref("c1", "open")).toBe("/companies/c1?tab=tasks");
  });
  it("adds ?show= for done and all", () => {
    expect(taskShowHref("c1", "done")).toBe("/companies/c1?tab=tasks&show=done");
    expect(taskShowHref("c1", "all")).toBe("/companies/c1?tab=tasks&show=all");
  });
});
