import { describe, expect, it } from "vitest";
import { primaryAction } from "./primary-action";

describe("primaryAction", () => {
  it("says Start before anything is done and no field is current", () => {
    expect(primaryAction({ done: 0, total: 3 }, null)).toEqual({ kind: "start", label: "Start" });
  });

  it("says Next field once a field is current or something is done", () => {
    expect(primaryAction({ done: 0, total: 3 }, "a")).toEqual({ kind: "next", label: "Next field" });
    expect(primaryAction({ done: 1, total: 3 }, null)).toEqual({ kind: "next", label: "Next field" });
  });

  it("says Finish signing when every required field is filled", () => {
    expect(primaryAction({ done: 3, total: 3 }, "a")).toEqual({ kind: "finish", label: "Finish signing" });
  });

  it("finishes when nothing is required at all", () => {
    expect(primaryAction({ done: 0, total: 0 }, null)).toEqual({ kind: "finish", label: "Finish signing" });
  });
});
