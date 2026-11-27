import { describe, expect, it } from "vitest";
import { allowedTaskActions } from "./allowed-task-actions";
import { canMarkFailed } from "./can-mark-failed";

describe("allowedTaskActions", () => {
  it("lets an open task be paused, completed, marked waiting on the client or cancelled", () => {
    expect(allowedTaskActions("IN_PROGRESS")).toEqual(["pause", "complete", "waitClient", "cancel"]);
  });

  it("lets a paused task, or one waiting on the client, be resumed or cancelled", () => {
    expect(allowedTaskActions("PAUSED")).toEqual(["resume", "cancel"]);
    expect(allowedTaskActions("WAITING_ON_CLIENT")).toEqual(["resume", "cancel"]);
  });

  it("lets a failed task be retried or cancelled", () => {
    expect(allowedTaskActions("FAILED")).toEqual(["retry", "cancel"]);
  });

  it("offers nothing for a finished task", () => {
    expect(allowedTaskActions("COMPLETED")).toEqual([]);
    expect(allowedTaskActions("CANCELLED")).toEqual([]);
  });
});

describe("canMarkFailed", () => {
  it("is allowed while a task is open or waiting, not when paused, failed or finished", () => {
    expect(canMarkFailed("IN_PROGRESS")).toBe(true);
    expect(canMarkFailed("WAITING_ON_CLIENT")).toBe(true);
    expect(canMarkFailed("PAUSED")).toBe(false);
    expect(canMarkFailed("FAILED")).toBe(false);
    expect(canMarkFailed("COMPLETED")).toBe(false);
  });
});
