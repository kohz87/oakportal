import { describe, expect, it } from "vitest";
import { allowedTaskActions } from "./allowed-task-actions";

describe("allowedTaskActions", () => {
  it("lets an open task be paused, completed or cancelled", () => {
    expect(allowedTaskActions("IN_PROGRESS")).toEqual(["pause", "complete", "cancel"]);
  });

  it("lets a paused task be resumed or cancelled", () => {
    expect(allowedTaskActions("PAUSED")).toEqual(["resume", "cancel"]);
  });

  it("offers nothing for a finished task", () => {
    expect(allowedTaskActions("COMPLETED")).toEqual([]);
    expect(allowedTaskActions("CANCELLED")).toEqual([]);
  });
});
