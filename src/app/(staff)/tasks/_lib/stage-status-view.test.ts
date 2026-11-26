import { describe, expect, it } from "vitest";
import { stageStatusView } from "./stage-status-view";

describe("stageStatusView", () => {
  it("marks a failed stage red", () => {
    expect(stageStatusView("FAILED")).toEqual({ label: "Failed", tone: "red" });
  });
});
