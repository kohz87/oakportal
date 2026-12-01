import { describe, expect, it } from "vitest";
import { statusLabel } from "./statusLabel";

describe("statusLabel", () => {
  it("writes known and unknown status codes as words with a capital", () => {
    expect(statusLabel("COMPLETED")).toBe("Completed");
    expect(statusLabel("completed")).toBe("Completed");
    expect(statusLabel("IN_PROGRESS")).toBe("In progress");
    expect(statusLabel("in_progress")).toBe("In progress");
  });
  it("leaves text that is already words alone", () => {
    expect(statusLabel("Waiting on client")).toBe("Waiting on client");
  });
});
